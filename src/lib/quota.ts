import type { Prisma } from "@prisma/client";
import { prisma } from "./prisma";

export const DAILY_SIMULATION_LIMIT = 5;
export const SIMULATION_ACTION_TYPE = "RUN_SIMULATION";
export const QUOTA_WINDOW_MS = 24 * 60 * 60 * 1000; // 24 saat

export const QUOTA_EXCEEDED_MESSAGE =
  "Günlük simülasyon limitinize (5/5) ulaştınız. Mevcut kayıtlı simülasyonlarınızı incelemeye devam edebilirsiniz; yeni haklarınız yarın tanımlanacaktır.";

export interface QuotaStatus {
  limit: number;
  used: number;
  remaining: number;
  isExceeded: boolean;
  nextResetAt: string | null;
}

export function computeQuotaStatus(
  timestamps: Date[],
  now: Date = new Date(),
  limit: number = DAILY_SIMULATION_LIMIT
): QuotaStatus {
  const windowStartMs = now.getTime() - QUOTA_WINDOW_MS;
  const activeTimestamps = timestamps
    .filter((dt) => dt.getTime() >= windowStartMs)
    .sort((a, b) => a.getTime() - b.getTime());

  const used = activeTimestamps.length;
  const remaining = Math.max(0, limit - used);
  const isExceeded = remaining <= 0;
  const nextResetAt =
    isExceeded && activeTimestamps.length > 0
      ? new Date(activeTimestamps[0].getTime() + QUOTA_WINDOW_MS).toISOString()
      : null;

  return {
    limit,
    used,
    remaining,
    isExceeded,
    nextResetAt,
  };
}

export async function getUserSimulationQuota(
  userId: string
): Promise<QuotaStatus> {
  const now = new Date();
  const windowStart = new Date(now.getTime() - QUOTA_WINDOW_MS);

  const logs = await prisma.usageLog.findMany({
    where: {
      userId,
      actionType: SIMULATION_ACTION_TYPE,
      createdAt: { gte: windowStart },
    },
    select: { createdAt: true },
    orderBy: { createdAt: "asc" },
  });

  return computeQuotaStatus(
    logs.map((l) => l.createdAt),
    now,
    DAILY_SIMULATION_LIMIT
  );
}

export class QuotaExceededError extends Error {
  constructor(public readonly quota: QuotaStatus) {
    super(QUOTA_EXCEEDED_MESSAGE);
    this.name = "QuotaExceededError";
  }
}

/**
 * Kota hakkını transaction içinde atomik olarak tüketir.
 * Kullanıcıya özel advisory lock sayesinde aynı anda gelen istekler sıraya girer;
 * böylece eşzamanlı isteklerle günlük limitin aşılması engellenir.
 */
export async function consumeSimulationQuota(
  tx: Prisma.TransactionClient,
  userId: string,
  now: Date = new Date()
): Promise<void> {
  await tx.$executeRaw`SELECT pg_advisory_xact_lock(hashtext(${userId}))`;

  const windowStart = new Date(now.getTime() - QUOTA_WINDOW_MS);
  const logs = await tx.usageLog.findMany({
    where: {
      userId,
      actionType: SIMULATION_ACTION_TYPE,
      createdAt: { gte: windowStart },
    },
    select: { createdAt: true },
  });

  const status = computeQuotaStatus(
    logs.map((l) => l.createdAt),
    now,
    DAILY_SIMULATION_LIMIT
  );
  if (status.isExceeded) {
    throw new QuotaExceededError(status);
  }

  await tx.usageLog.create({
    data: { userId, actionType: SIMULATION_ACTION_TYPE },
  });
}
