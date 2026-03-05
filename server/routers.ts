import { z } from 'zod';
import { TRPCError } from '@trpc/server';
import { COOKIE_NAME, ONE_YEAR_MS } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, protectedProcedure, router } from "./_core/trpc";
import {
  createBacktestJob, getBacktestJobById, getBacktestJobsByUser,
  getBacktestTradesByJob, deleteBacktestJob,
  getUserByUsername, createUser, updateUserPassword, updateLastSignedIn, getUserById,
} from './db';
import { runBacktest, STRATEGY_PRESETS } from './backtestEngine';
import { scanSignals } from './signalScanner';
import { UNIQUE_STOCK_POOL, filterByMarketCap } from '../shared/stockPool';
import { fetchDailyPrices } from './yahooFinance';
import bcrypt from 'bcryptjs';
import { SignJWT, jwtVerify } from 'jose';
import { ENV } from './_core/env';

// ===== 首页高分股缓存（内存，1小时有效）=====
const TOP_STOCKS_CACHE_TTL = 60 * 60 * 1000; // 1 hour
let topStocksCache: {
  data: { stocks: any[]; totalScanned: number; scanTime: number; cachedAt: number };
  fetchedAt: number;
} | null = null;
let topStocksFetching = false;

async function refreshTopStocksCache() {
  if (topStocksFetching) return;
  topStocksFetching = true;
  try {
    const result = await scanSignals({ marketCapFilter: '100b', buyThreshold: 50, sellThreshold: 30 });
    const allSignals = [...result.buySignals, ...result.watchSignals]
      .sort((a, b) => b.totalScore - a.totalScore)
      .slice(0, 10);
    topStocksCache = {
      data: { stocks: allSignals, totalScanned: result.totalScanned, scanTime: result.scanTime, cachedAt: Date.now() },
      fetchedAt: Date.now(),
    };
  } catch (e) {
    console.error('[topStocks cache] refresh failed:', e);
  } finally {
    topStocksFetching = false;
  }
}

// 预热缓存：服务器启动后延迟 5s 开始预载
setTimeout(() => { refreshTopStocksCache().catch(() => {}); }, 5000);

// ===== JWT 工具 ======
const SESSION_SECRET = new TextEncoder().encode(ENV.cookieSecret || 'fallback-secret-key-change-in-prod');

async function signToken(userId: number, username: string): Promise<string> {
  return new SignJWT({ userId, username, appId: ENV.appId || 'us-stock-backtest' })
    .setProtectedHeader({ alg: 'HS256', typ: 'JWT' })
    .setExpirationTime(Math.floor((Date.now() + ONE_YEAR_MS) / 1000))
    .sign(SESSION_SECRET);
}

async function verifyToken(token: string): Promise<{ userId: number; username: string } | null> {
  try {
    const { payload } = await jwtVerify(token, SESSION_SECRET, { algorithms: ['HS256'] });
    const { userId, username } = payload as Record<string, unknown>;
    if (typeof userId !== 'number' || typeof username !== 'string') return null;
    return { userId, username };
  } catch {
    return null;
  }
}

export const appRouter = router({
  system: systemRouter,

  // ===== 简易认证 =====
  auth: router({
    /** 当前登录用户信息 */
    me: publicProcedure.query(async ({ ctx }) => {
      // 从 cookie 中读取 session
      const cookieHeader = ctx.req.headers.cookie ?? '';
      const cookieMap = Object.fromEntries(
        cookieHeader.split(';').map(c => {
          const [k, ...v] = c.trim().split('=');
          return [k?.trim() ?? '', v.join('=')];
        })
      );
      const token = cookieMap[COOKIE_NAME];
      if (!token) return null;
      const session = await verifyToken(token);
      if (!session) return null;
      const user = await getUserById(session.userId);
      if (!user) return null;
      return {
        id: user.id,
        username: user.username,
        name: user.name,
        role: user.role,
        createdAt: user.createdAt,
      };
    }),

    /** 注册 */
    register: publicProcedure
      .input(z.object({
        username: z.string().min(3).max(32).regex(/^[a-zA-Z0-9_]+$/, '用户名只能包含字母、数字和下划线'),
        password: z.string().min(6).max(64),
        name: z.string().max(64).optional(),
      }))
      .mutation(async ({ ctx, input }) => {
        const existing = await getUserByUsername(input.username);
        if (existing) {
          throw new TRPCError({ code: 'CONFLICT', message: '用户名已被占用' });
        }
        const passwordHash = await bcrypt.hash(input.password, 12);
        const user = await createUser(input.username, passwordHash, input.name);
        const token = await signToken(user.id, user.username);
        const cookieOptions = getSessionCookieOptions(ctx.req);
        ctx.res.cookie(COOKIE_NAME, token, { ...cookieOptions, maxAge: ONE_YEAR_MS });
        return { success: true, username: user.username };
      }),

    /** 登录 */
    login: publicProcedure
      .input(z.object({
        username: z.string().min(1),
        password: z.string().min(1),
      }))
      .mutation(async ({ ctx, input }) => {
        const user = await getUserByUsername(input.username);
        if (!user) {
          throw new TRPCError({ code: 'UNAUTHORIZED', message: '用户名或密码错误' });
        }
        const valid = await bcrypt.compare(input.password, user.passwordHash);
        if (!valid) {
          throw new TRPCError({ code: 'UNAUTHORIZED', message: '用户名或密码错误' });
        }
        await updateLastSignedIn(user.id);
        const token = await signToken(user.id, user.username);
        const cookieOptions = getSessionCookieOptions(ctx.req);
        ctx.res.cookie(COOKIE_NAME, token, { ...cookieOptions, maxAge: ONE_YEAR_MS });
        return { success: true, username: user.username };
      }),

    /** 退出登录 */
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return { success: true } as const;
    }),

    /** 修改密码 */
    changePassword: protectedProcedure
      .input(z.object({
        oldPassword: z.string().min(1),
        newPassword: z.string().min(6).max(64),
      }))
      .mutation(async ({ ctx, input }) => {
        const user = await getUserById(ctx.user.id);
        if (!user) throw new TRPCError({ code: 'NOT_FOUND', message: '用户不存在' });
        const valid = await bcrypt.compare(input.oldPassword, user.passwordHash);
        if (!valid) {
          throw new TRPCError({ code: 'UNAUTHORIZED', message: '旧密码错误' });
        }
        const newHash = await bcrypt.hash(input.newPassword, 12);
        await updateUserPassword(user.id, newHash);
        return { success: true };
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
        stopLoss: z.number().min(0.1).max(100).nullable().optional(),
        takeProfit: z.number().min(0.1).max(1000).nullable().optional(),
      }))
      .mutation(async ({ ctx, input }) => {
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
          stopLoss: input.stopLoss != null ? String(input.stopLoss) : null,
          takeProfit: input.takeProfit != null ? String(input.takeProfit) : null,
          status: 'pending',
          progress: 0,
        });

        const insertId = (result as any)[0]?.insertId ?? (result as any).insertId;
        const jobId = Number(insertId);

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
              stopLoss: input.stopLoss ?? null,
              takeProfit: input.takeProfit ?? null,
            });
          } catch (err) {
            console.error(`[Backtest] Job ${jobId} failed:`, err);
          }
        });

        return { jobId, status: 'pending' };
      }),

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
            stopLoss: job.stopLoss ? Number(job.stopLoss) : null,
            takeProfit: job.takeProfit ? Number(job.takeProfit) : null,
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
            buySignals: t.buySignals,
            sellReason: (t as any).sellReason ?? null,
          })),
          equityCurve,
          // 汇总统计（使用数据库存储的真实数据）
          summary: {
            totalReturnAmount: job.totalReturnAmount ? Number(job.totalReturnAmount) : null,
            totalFees: job.totalFees ? Number(job.totalFees) : null,
            finalCapital: job.finalCapital ? Number(job.finalCapital) : null,
          },
        };
      }),

    list: protectedProcedure.query(async ({ ctx }) => {
      const jobs = await getBacktestJobsByUser(ctx.user.id);
      return jobs.map(job => ({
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
        stopLoss: job.stopLoss ? Number(job.stopLoss) : null,
        takeProfit: job.takeProfit ? Number(job.takeProfit) : null,
        status: job.status,
        progress: job.progress,
        totalReturn: job.totalReturn ? Number(job.totalReturn) : null,
        totalReturnAmount: job.totalReturnAmount ? Number(job.totalReturnAmount) : null,
        totalFees: job.totalFees ? Number(job.totalFees) : null,
        finalCapital: job.finalCapital ? Number(job.finalCapital) : null,
        maxDrawdown: job.maxDrawdown ? Number(job.maxDrawdown) : null,
        winRate: job.winRate ? Number(job.winRate) : null,
        sharpeRatio: job.sharpeRatio ? Number(job.sharpeRatio) : null,
        totalTrades: job.totalTrades,
        benchmarkReturn: job.benchmarkReturn ? Number(job.benchmarkReturn) : null,
        stocksScanned: job.stocksScanned,
        createdAt: job.createdAt,
      }));
    }),

    delete: protectedProcedure
      .input(z.object({ jobId: z.number() }))
      .mutation(async ({ ctx, input }) => {
        await deleteBacktestJob(input.jobId, ctx.user.id);
        return { success: true };
      }),

    strategies: publicProcedure.query(() => STRATEGY_PRESETS),
  }),

  // ===== 市场数据 =====
  market: router({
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

  // ===== 首页 Top10 推荐（快速扫描，仅扫大市值股票） =====
  home: router({
    topStocks: publicProcedure
      .input(z.object({ forceRefresh: z.boolean().optional() }).optional())
      .query(async ({ input }) => {
        const forceRefresh = input?.forceRefresh ?? false;
        const now = Date.now();
        const cacheExpired = !topStocksCache || (now - topStocksCache.fetchedAt) > TOP_STOCKS_CACHE_TTL;

        if (forceRefresh || cacheExpired) {
          // 强制刷新或缓存失效：同步等待结果
          await refreshTopStocksCache();
        } else if (!topStocksFetching && (now - topStocksCache!.fetchedAt) > TOP_STOCKS_CACHE_TTL / 2) {
          // 缓存超过半个小时：后台异步更新，本次请求仍返回旧缓存
          refreshTopStocksCache().catch(() => {});
        }

        if (topStocksCache) {
          return topStocksCache.data;
        }
        // 缓存为空且刷新失败，返回空结果
        return { stocks: [], totalScanned: 0, scanTime: 0, cachedAt: 0 };
      }),
  }),
  // ===== 今日信号扫描 =====
  signals: router({
    scan: protectedProcedure
      .input(z.object({
        marketCapFilter: z.enum(['all', '1b', '10b', '100b', '500b']).default('all'),
        buyThreshold: z.number().min(0).max(100).default(60),
        sellThreshold: z.number().min(0).max(100).default(40),
      }))
      .mutation(async ({ input }) => {
        const result = await scanSignals({
          marketCapFilter: input.marketCapFilter,
          buyThreshold: input.buyThreshold,
          sellThreshold: input.sellThreshold,
        });
        return result;
      }),
  }),

  // ===== 回测对比 =====
  compare: router({
    getMultiple: protectedProcedure
      .input(z.object({ jobIds: z.array(z.number()).min(2).max(3) }))
      .query(async ({ ctx, input }) => {
        const results = await Promise.all(
          input.jobIds.map(async (jobId) => {
            const job = await getBacktestJobById(jobId);
            if (!job || job.userId !== ctx.user.id) return null;
            const equityCurve = job.equityCurve ? JSON.parse(job.equityCurve) : [];
            return {
              id: job.id,
              name: job.name,
              strategy: job.strategy,
              startDate: job.startDate,
              endDate: job.endDate,
              totalReturn: job.totalReturn ? Number(job.totalReturn) : null,
              maxDrawdown: job.maxDrawdown ? Number(job.maxDrawdown) : null,
              winRate: job.winRate ? Number(job.winRate) : null,
              sharpeRatio: job.sharpeRatio ? Number(job.sharpeRatio) : null,
              totalTrades: job.totalTrades,
              benchmarkReturn: job.benchmarkReturn ? Number(job.benchmarkReturn) : null,
              buyThreshold: Number(job.buyThreshold),
              sellThreshold: Number(job.sellThreshold),
              stopLoss: job.stopLoss ? Number(job.stopLoss) : null,
              takeProfit: job.takeProfit ? Number(job.takeProfit) : null,
              equityCurve,
            };
          })
        );
        return results.filter(Boolean);
      }),
  }),
});

export type AppRouter = typeof appRouter;
