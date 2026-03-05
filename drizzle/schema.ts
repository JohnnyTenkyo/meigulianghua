import { int, mysqlEnum, mysqlTable, text, timestamp, varchar, decimal } from "drizzle-orm/mysql-core";

export const users = mysqlTable("users", {
  id: int("id").autoincrement().primaryKey(),
  // 简易登录字段
  username: varchar("username", { length: 64 }).notNull().unique(),
  passwordHash: varchar("passwordHash", { length: 255 }).notNull(),
  // 兼容旧字段（保留以防迁移问题）
  openId: varchar("openId", { length: 64 }).unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/**
 * 回测任务表
 */
export const backtestJobs = mysqlTable("backtest_jobs", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
  name: varchar("name", { length: 128 }).notNull(),
  // 策略参数
  strategy: mysqlEnum("strategy", ["classic", "aggressive", "conservative", "custom"]).default("classic").notNull(),
  buyThreshold: decimal("buyThreshold", { precision: 5, scale: 2 }).default("60.00").notNull(),
  sellThreshold: decimal("sellThreshold", { precision: 5, scale: 2 }).default("40.00").notNull(),
  // 时间范围
  startDate: varchar("startDate", { length: 12 }).notNull(),
  endDate: varchar("endDate", { length: 12 }).notNull(),
  // 市值筛选
  marketCapFilter: mysqlEnum("marketCapFilter", ["all", "1b", "10b", "100b", "500b"]).default("all").notNull(),
  // 初始资金
  initialCapital: decimal("initialCapital", { precision: 16, scale: 2 }).default("100000.00").notNull(),
  // 每笔仓位比例 (%)
  positionSize: decimal("positionSize", { precision: 5, scale: 2 }).default("10.00").notNull(),
  // 止损止盈参数（可选，null 表示不启用）
  stopLoss: decimal("stopLoss", { precision: 6, scale: 2 }),   // 止损百分比，如 8.00 表示 -8%
  takeProfit: decimal("takeProfit", { precision: 6, scale: 2 }), // 止盈百分比，如 25.00 表示 +25%
  // 状态
  status: mysqlEnum("status", ["pending", "running", "completed", "failed"]).default("pending").notNull(),
  progress: int("progress").default(0).notNull(),
  errorMessage: text("errorMessage"),
  // 结果摘要
  totalReturn: decimal("totalReturn", { precision: 10, scale: 4 }),
  totalReturnAmount: decimal("totalReturnAmount", { precision: 16, scale: 2 }), // 总收益金额（美元）
  totalFees: decimal("totalFees", { precision: 16, scale: 2 }),                 // 总费用（美元）
  finalCapital: decimal("finalCapital", { precision: 16, scale: 2 }),            // 回测结束时资金
  maxDrawdown: decimal("maxDrawdown", { precision: 10, scale: 4 }),
  winRate: decimal("winRate", { precision: 10, scale: 4 }),
  sharpeRatio: decimal("sharpeRatio", { precision: 10, scale: 4 }),
  totalTrades: int("totalTrades"),
  benchmarkReturn: decimal("benchmarkReturn", { precision: 10, scale: 4 }),
  equityCurve: text("equityCurve"),
  stocksScanned: int("stocksScanned").default(0),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type BacktestJob = typeof backtestJobs.$inferSelect;
export type InsertBacktestJob = typeof backtestJobs.$inferInsert;

/**
 * 回测交易记录表
 */
export const backtestTrades = mysqlTable("backtest_trades", {
  id: int("id").autoincrement().primaryKey(),
  jobId: int("jobId").notNull().references(() => backtestJobs.id, { onDelete: "cascade" }),
  symbol: varchar("symbol", { length: 20 }).notNull(),
  buyDate: varchar("buyDate", { length: 12 }).notNull(),
  buyPrice: decimal("buyPrice", { precision: 16, scale: 4 }).notNull(),
  buyScore: decimal("buyScore", { precision: 6, scale: 2 }),
  buySignals: text("buySignals"),
  sellDate: varchar("sellDate", { length: 12 }),
  sellPrice: decimal("sellPrice", { precision: 16, scale: 4 }),
  sellScore: decimal("sellScore", { precision: 6, scale: 2 }),
  quantity: decimal("quantity", { precision: 16, scale: 4 }).notNull(),
  investAmount: decimal("investAmount", { precision: 16, scale: 2 }).notNull(),
  pnl: decimal("pnl", { precision: 16, scale: 2 }),
  pnlPercent: decimal("pnlPercent", { precision: 10, scale: 4 }),
  holdingDays: int("holdingDays"),
  status: mysqlEnum("status", ["open", "closed"]).default("open").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type BacktestTrade = typeof backtestTrades.$inferSelect;
export type InsertBacktestTrade = typeof backtestTrades.$inferInsert;
