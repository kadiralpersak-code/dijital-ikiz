import { beforeEach, describe, expect, it, vi } from "vitest";
import { SAMPLE_CLASSROOM_DATA } from "@/lib/constants";
import { toClassroomData } from "@/lib/classroomModel";
import type { QuotaStatus } from "@/lib/quota";

const USER_ID = "11111111-1111-4111-8111-111111111111";
const CLASSROOM_ID = "22222222-2222-4222-8222-222222222222";

const mocks = vi.hoisted(() => ({
  session: null as null | { userId: string },
  classroom: null as unknown,
  consumeError: null as Error | null,
  created: [] as unknown[],
}));

vi.mock("@/lib/auth", () => ({
  getCurrentSession: vi.fn(async () => mocks.session),
}));

vi.mock("@/lib/prisma", () => ({
  prisma: {
    classroom: { findFirst: vi.fn(async () => mocks.classroom) },
    referenceValue: { findMany: vi.fn(async () => []) },
    $transaction: vi.fn(async (fn: (tx: unknown) => unknown) =>
      fn({
        simulation: {
          create: vi.fn(async ({ data }: { data: Record<string, unknown> }) => {
            mocks.created.push(data);
            return { id: "sim-1", ...data, classroom: { id: CLASSROOM_ID, name: "Test" } };
          }),
        },
      })
    ),
  },
}));

vi.mock("@/lib/quota", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/quota")>();
  const freeQuota: QuotaStatus = {
    limit: 5,
    used: 0,
    remaining: 5,
    isExceeded: false,
    nextResetAt: null,
  };
  return {
    ...actual,
    getUserSimulationQuota: vi.fn(async () => freeQuota),
    consumeSimulationQuota: vi.fn(async () => {
      if (mocks.consumeError) throw mocks.consumeError;
    }),
  };
});

const { POST } = await import("../route");
const { QuotaExceededError } = await import("@/lib/quota");

function post(body: unknown) {
  return POST(
    new Request("http://localhost/api/simulations", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    })
  );
}

const validBody = {
  classroomId: CLASSROOM_ID,
  outdoorTempC: 5,
  targetIndoorTempC: 21,
  whatIf: { upgradeToLed: true },
};

describe("POST /api/simulations", () => {
  beforeEach(() => {
    mocks.session = { userId: USER_ID };
    mocks.classroom = {
      id: CLASSROOM_ID,
      userId: USER_ID,
      ...toClassroomData(SAMPLE_CLASSROOM_DATA),
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    mocks.consumeError = null;
    mocks.created = [];
  });

  it("giriş yapılmamışsa 401 döner", async () => {
    mocks.session = null;
    const res = await post(validBody);
    expect(res.status).toBe(401);
  });

  it("geçersiz parametrede Türkçe hata ile 400 döner", async () => {
    const res = await post({ ...validBody, targetIndoorTempC: 40 });
    expect(res.status).toBe(400);
    expect((await res.json()).error).toContain("en fazla 28");
  });

  it("başka kullanıcının sınıfı için 404 döner", async () => {
    mocks.classroom = null;
    const res = await post(validBody);
    expect(res.status).toBe(404);
  });

  it("kota transaction içinde doluysa 429 döner ve kayıt oluşturmaz", async () => {
    mocks.consumeError = new QuotaExceededError({
      limit: 5,
      used: 5,
      remaining: 0,
      isExceeded: true,
      nextResetAt: new Date().toISOString(),
    });
    const res = await post(validBody);
    expect(res.status).toBe(429);
    expect(mocks.created).toHaveLength(0);
  });

  it("başarılı simülasyonda 201, karşılaştırma ve mevcut duruma göre sapma döner", async () => {
    const res = await post(validBody);
    expect(res.status).toBe(201);
    const data = await res.json();
    expect(data.comparison.scenarioLabel).toBe("LED Dönüşümü");
    expect(data.comparison.cost.annualSavedTl).toBeGreaterThan(0);
    const saved = mocks.created[0] as { actualVsEstimatedDiffKwh: number };
    expect(saved.actualVsEstimatedDiffKwh).toBe(
      data.comparison.baseline.actualVsEstimatedDiffKwh
    );
  });
});
