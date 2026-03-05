import { eq, desc, and } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { users, backtestJobs, backtestTrades, type InsertBacktestJob } from "../drizzle/schema";

let _db: ReturnType<typeof drizzle> | null = null;

export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      _db = drizzle(process.env.DATABASE_URL);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

// ===== 用户认证相关 =====

/** 通过用户名查找用户 */
export async function getUserByUsername(username: string) {
  const db = await getDb();
  if (!db) return null;
  const rows = await db.select().from(users).where(eq(users.username, username)).limit(1);
  return rows[0] ?? null;
}

/** 通过 ID 查找用户 */
export async function getUserById(id: number) {
  const db = await getDb();
  if (!db) return null;
  const rows = await db.select().from(users).where(eq(users.id, id)).limit(1);
  return rows[0] ?? null;
}

/** 创建新用户 */
export async function createUser(username: string, passwordHash: string, name?: string) {
  const db = await getDb();
  if (!db) throw new Error('DB not available');
  await db.insert(users).values({
    username,
    passwordHash,
    name: name ?? username,
    lastSignedIn: new Date(),
  });
  const created = await getUserByUsername(username);
  return created!;
}

/** 更新密码 */
export async function updateUserPassword(userId: number, passwordHash: string) {
  const db = await getDb();
  if (!db) throw new Error('DB not available');
  await db.update(users)
    .set({ passwordHash, updatedAt: new Date() })
    .where(eq(users.id, userId));
}

/** 更新最后登录时间 */
export async function updateLastSignedIn(userId: number) {
  const db = await getDb();
  if (!db) return;
  await db.update(users)
    .set({ lastSignedIn: new Date() })
    .where(eq(users.id, userId));
}

// ===== Backtest Job Queries =====

export async function createBacktestJob(data: InsertBacktestJob) {
  const db = await getDb();
  if (!db) throw new Error('DB not available');
  const result = await db.insert(backtestJobs).values(data);
  return result;
}

export async function getBacktestJobById(id: number) {
  const db = await getDb();
  if (!db) return null;
  const rows = await db.select().from(backtestJobs).where(eq(backtestJobs.id, id)).limit(1);
  return rows[0] ?? null;
}

export async function getBacktestJobsByUser(userId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(backtestJobs)
    .where(eq(backtestJobs.userId, userId))
    .orderBy(desc(backtestJobs.createdAt));
}

export async function getBacktestTradesByJob(jobId: number) {
  const db = await getDb();
  if (!db) return [];
  return db.select().from(backtestTrades)
    .where(eq(backtestTrades.jobId, jobId))
    .orderBy(backtestTrades.buyDate);
}

export async function deleteBacktestJob(id: number, userId: number) {
  const db = await getDb();
  if (!db) return;
  await db.delete(backtestJobs)
    .where(and(eq(backtestJobs.id, id), eq(backtestJobs.userId, userId)));
}
