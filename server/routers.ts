import { z } from 'zod';
import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import {
  createBacktestJob, getBacktestJobById, getBacktestJobsByUser,
  getBacktestTradesByJob, deleteBacktestJob
} from './db';
import { runBacktest, STRATEGY_PRESETS } from './backtestEngine';
import { UNIQUE_STOCK_POOL, filterByMarketCap } from '../shared/stockPool';
import { fetchDailyPrices } from './yahooFinance';

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),
  }),

  // ===== 股票池 =====
  stocks: router({
    list: publicProcedure
      .input(z.object({
        marketCapFilter: z.enum(['all', '1b', '10b', '100b', '500b']).default('all'),
        sector: z.string().optional(),
        search: z.string().optional(),
      }))
      .query(({ input }) => {
        let stocks = filterByMarketCap(UNIQUE_STOCK_POOL, input.marketCapFilter);
        if (input.sector && input.sector !== 'all') {
          stocks = stocks.filter(s => s.sectors.includes(input.sector as any));
        }
        if (input.search) {
          const q = input.search.toUpperCase();
          stocks = stocks.filter(s => s.symbol.includes(q) || s.name.toLowerCase().includes(input.search!.toLowerCase()));
        }
        return { stocks, total: stocks.length };
      }),

    count: publicProcedure
      .input(z.object({ marketCapFilter: z.enum(['all', '1b', '10b', '100b', '500b']).default('all') }))
      .query(({ input }) => {
        const stocks = filterByMarketCap(UNIQUE_STOCK_POOL, input.marketCapFilter);
        return { count: stocks.length };
      }),

    sectors: publicProcedure.query(() => {
      const sectorSet = new Set<string>();
      UNIQUE_STOCK_POOL.forEach(s => s.sectors.forEach(sec => sectorSet.add(sec)));
      return Array.from(sectorSet).sort();
    }),
  }),

  // ===== 回测任务 =====
  backtest: router({
    // 创建并启动回测
    create: protectedProcedure
      .input(z.object({
        name: z.string().min(1).max(128),
        strategy: z.enum(['classic', 'aggressive', 'conservative', 'custom']),
        buyThreshold: z.number().min(0).max(100),
        sellThreshold: z.number().min(0).max(100),
        startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        endDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
        marketCapFilter: z.enum(['all', '1b', '10b', '100b', '500b']),
        initialCapital: z.number().min(1000).max(100000000),
        positionSize: z.number().min(1).max(100),
      }))
      .mutation(async ({ ctx, input }) => {
        // 创建任务记录
        const result = await createBacktestJob({
          userId: ctx.user.id,
          name: input.name,
          strategy: input.strategy,
          buyThreshold: String(input.buyThreshold),
          sellThreshold: String(input.sellThreshold),
          startDate: input.startDate,
          endDate: input.endDate,
          marketCapFilter: input.marketCapFilter,
          initialCapital: String(input.initialCapital),
          positionSize: String(input.positionSize),
          status: 'pending',
          progress: 0,
        });

        const insertId = (result as any)[0]?.insertId ?? (result as any).insertId;
        const jobId = Number(insertId);

        // 异步启动回测（不阻塞响应）
        setImmediate(async () => {
          try {
            await runBacktest({
              jobId,
              strategy: input.strategy,
              buyThreshold: input.buyThreshold,
              sellThreshold: input.sellThreshold,
              startDate: input.startDate,
              endDate: input.endDate,
              marketCapFilter: input.marketCapFilter,
              initialCapital: input.initialCapital,
              positionSize: input.positionSize,
            });
          } catch (err) {
            console.error(`[Backtest] Job ${jobId} failed:`, err);
          }
        });

        return { jobId, status: 'pending' };
      }),

    // 获取任务状态和进度
    status: protectedProcedure
      .input(z.object({ jobId: z.number() }))
      .query(async ({ ctx, input }) => {
        const job = await getBacktestJobById(input.jobId);
        if (!job || job.userId !== ctx.user.id) return null;
        return {
          id: job.id,
          name: job.name,
          status: job.status,
          progress: job.progress,
          stocksScanned: job.stocksScanned,
          errorMessage: job.errorMessage,
          totalReturn: job.totalReturn ? Number(job.totalReturn) : null,
          maxDrawdown: job.maxDrawdown ? Number(job.maxDrawdown) : null,
          winRate: job.winRate ? Number(job.winRate) : null,
          sharpeRatio: job.sharpeRatio ? Number(job.sharpeRatio) : null,
          totalTrades: job.totalTrades,
          benchmarkReturn: job.benchmarkReturn ? Number(job.benchmarkReturn) : null,
          createdAt: job.createdAt,
        };
      }),

    // 获取完整回测结果
    result: protectedProcedure
      .input(z.object({ jobId: z.number() }))
      .query(async ({ ctx, input }) => {
        const job = await getBacktestJobById(input.jobId);
        if (!job || job.userId !== ctx.user.id) return null;

        const trades = await getBacktestTradesByJob(input.jobId);
        const equityCurve = job.equityCurve ? JSON.parse(job.equityCurve) : [];

        return {
          job: {
            id: job.id,
            name: job.name,
            strategy: job.strategy,
            buyThreshold: Number(job.buyThreshold),
            sellThreshold: Number(job.sellThreshold),
            startDate: job.startDate,
            endDate: job.endDate,
            marketCapFilter: job.marketCapFilter,
            initialCapital: Number(job.initialCapital),
            positionSize: Number(job.positionSize),
            status: job.status,
            progress: job.progress,
            totalReturn: job.totalReturn ? Number(job.totalReturn) : null,
            maxDrawdown: job.maxDrawdown ? Number(job.maxDrawdown) : null,
            winRate: job.winRate ? Number(job.winRate) : null,
            sharpeRatio: job.sharpeRatio ? Number(job.sharpeRatio) : null,
            totalTrades: job.totalTrades,
            benchmarkReturn: job.benchmarkReturn ? Number(job.benchmarkReturn) : null,
            stocksScanned: job.stocksScanned,
            createdAt: job.createdAt,
          },
          trades: trades.map(t => ({
            id: t.id,
            symbol: t.symbol,
            buyDate: t.buyDate,
            buyPrice: Number(t.buyPrice),
            buyScore: t.buyScore ? Number(t.buyScore) : null,
            sellDate: t.sellDate,
            sellPrice: t.sellPrice ? Number(t.sellPrice) : null,
            sellScore: t.sellScore ? Number(t.sellScore) : null,
            quantity: Number(t.quantity),
            investAmount: Number(t.investAmount),
            pnl: t.pnl ? Number(t.pnl) : null,
            pnlPercent: t.pnlPercent ? Number(t.pnlPercent) : null,
            holdingDays: t.holdingDays,
            status: t.status,
          })),
          equityCurve,
        };
      }),

    // 获取历史回测列表
    list: protectedProcedure.query(async ({ ctx }) => {
      const jobs = await getBacktestJobsByUser(ctx.user.id);
      return jobs.map(job => ({
        id: job.id,
        name: job.name,
        strategy: job.strategy,
        startDate: job.startDate,
        endDate: job.endDate,
        marketCapFilter: job.marketCapFilter,
        status: job.status,
        progress: job.progress,
        totalReturn: job.totalReturn ? Number(job.totalReturn) : null,
        maxDrawdown: job.maxDrawdown ? Number(job.maxDrawdown) : null,
        winRate: job.winRate ? Number(job.winRate) : null,
        sharpeRatio: job.sharpeRatio ? Number(job.sharpeRatio) : null,
        totalTrades: job.totalTrades,
        benchmarkReturn: job.benchmarkReturn ? Number(job.benchmarkReturn) : null,
        stocksScanned: job.stocksScanned,
        createdAt: job.createdAt,
      }));
    }),

    // 删除回测
    delete: protectedProcedure
      .input(z.object({ jobId: z.number() }))
      .mutation(async ({ ctx, input }) => {
        await deleteBacktestJob(input.jobId, ctx.user.id);
        return { success: true };
      }),

    // 获取策略预设
    strategies: publicProcedure.query(() => STRATEGY_PRESETS),
  }),

  // ===== 市场数据 =====
  market: router({
    // 获取SPY基准数据
    spyData: publicProcedure
      .input(z.object({
        startDate: z.string(),
        endDate: z.string(),
      }))
      .query(async ({ input }) => {
        const prices = await fetchDailyPrices('SPY', input.startDate, input.endDate);
        return prices;
      }),
  }),
});

export type AppRouter = typeof appRouter;
