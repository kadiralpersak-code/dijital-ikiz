import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  session: null as null | { userId: string; email: string; fullName: string },
  upserts: [] as unknown[],
}));

vi.mock("@/lib/auth", () => ({ getCurrentSession: vi.fn(async () => mocks.session) }));
vi.mock("@/lib/prisma", () => ({
  prisma: {
    referenceValue: {
      upsert: vi.fn(async (args: unknown) => {
        mocks.upserts.push(args);
        return { key: "price.electricity" };
      }),
      deleteMany: vi.fn(async () => ({ count: 1 })),
    },
  },
}));

const { PUT } = await import("../[key]/route");

function put(key: string, body: unknown) {
  return PUT(
    new Request(`http://localhost/api/reference-values/${key}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    }),
    { params: Promise.resolve({ key }) }
  );
}

const valid = { value: 5.1, source: "EPDK tarife tablosu", sourceUrl: "https://www.epdk.gov.tr", verified: true };

describe("PUT /api/reference-values/[key]", () => {
  beforeEach(() => {
    process.env.ADMIN_EMAILS = "yonetici@okul.example";
    mocks.session = { userId: "u1", email: "yonetici@okul.example", fullName: "Yönetici" };
    mocks.upserts = [];
  });

  it("giriş yoksa 401", async () => {
    mocks.session = null;
    expect((await put("price.electricity", valid)).status).toBe(401);
  });

  it("yönetici değilse 403", async () => {
    mocks.session = { userId: "u2", email: "ogretmen@okul.example", fullName: "Öğretmen" };
    expect((await put("price.electricity", valid)).status).toBe(403);
  });

  it("bilinmeyen anahtar 404", async () => {
    expect((await put("price.altin", valid)).status).toBe(404);
  });

  it("aralık dışı değer 400", async () => {
    const res = await put("price.electricity", { ...valid, value: 500 });
    expect(res.status).toBe(400);
    expect((await res.json()).error).toContain("arasında");
  });

  it("http olmayan bağlantı 400", async () => {
    expect((await put("price.electricity", { ...valid, sourceUrl: "javascript:alert(1)" })).status).toBe(400);
  });

  it("geçerli güncellemeyi kaydeder ve güncelleyeni yazar", async () => {
    const res = await put("price.electricity", valid);
    expect(res.status).toBe(200);
    expect(mocks.upserts[0]).toMatchObject({
      where: { key: "price.electricity" },
      update: { value: 5.1, verified: true, updatedBy: "Yönetici" },
    });
  });
});
