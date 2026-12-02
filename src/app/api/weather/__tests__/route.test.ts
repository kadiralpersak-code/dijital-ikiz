import { beforeEach, describe, expect, it, vi } from "vitest";

const CLASSROOM_ID = "22222222-2222-4222-8222-222222222222";

const mocks = vi.hoisted(() => ({
  session: null as null | { userId: string },
  classroom: null as unknown,
  current: vi.fn(),
  monthly: vi.fn(),
}));

vi.mock("@/lib/auth", () => ({ getCurrentSession: vi.fn(async () => mocks.session) }));
vi.mock("@/lib/prisma", () => ({
  prisma: { classroom: { findFirst: vi.fn(async () => mocks.classroom) } },
}));
vi.mock("@/lib/weather", async (importOriginal) => {
  const actual = await importOriginal<typeof import("@/lib/weather")>();
  return {
    ...actual,
    fetchCurrentTemperature: mocks.current,
    fetchMonthlyMeanTemperature: mocks.monthly,
  };
});

const { GET } = await import("../route");
const { WeatherError } = await import("@/lib/weather");

function get(query: string) {
  return GET(new Request(`http://localhost/api/weather?${query}`));
}

describe("GET /api/weather", () => {
  beforeEach(() => {
    mocks.session = { userId: "u1" };
    mocks.classroom = { province: "Ankara", district: "Çankaya", latitude: 39.92, longitude: 32.86 };
    mocks.current.mockReset();
    mocks.monthly.mockReset();
  });

  it("giriş yoksa 401", async () => {
    mocks.session = null;
    expect((await get(`sinif=${CLASSROOM_ID}&mod=anlik`)).status).toBe(401);
  });

  it("geçersiz mod 400", async () => {
    expect((await get(`sinif=${CLASSROOM_ID}&mod=yanlis`)).status).toBe(400);
  });

  it("başkasının sınıfı 404", async () => {
    mocks.classroom = null;
    expect((await get(`sinif=${CLASSROOM_ID}&mod=anlik`)).status).toBe(404);
  });

  it("il girilmemiş sınıfta yönlendirici 400 mesajı", async () => {
    mocks.classroom = { province: null, district: null, latitude: null, longitude: null };
    const res = await get(`sinif=${CLASSROOM_ID}&mod=anlik`);
    expect(res.status).toBe(400);
    expect((await res.json()).error).toContain("il seçilmemiş");
  });

  it("anlık sıcaklığı ve kaynak notunu döner", async () => {
    mocks.current.mockResolvedValue(6.4);
    const data = await (await get(`sinif=${CLASSROOM_ID}&mod=anlik`)).json();
    expect(data.temperatureC).toBe(6.4);
    expect(data.description).toContain("Çankaya, Ankara");
    expect(data.attribution).toContain("Open-Meteo");
  });

  it("ay ortalaması yoksa 404", async () => {
    mocks.monthly.mockResolvedValue(null);
    expect((await get(`sinif=${CLASSROOM_ID}&mod=ay&yil=2026&ay=12`)).status).toBe(404);
  });

  it("servis çökerse 502 ve elle giriş önerisi", async () => {
    mocks.monthly.mockRejectedValue(new WeatherError("x"));
    const res = await get(`sinif=${CLASSROOM_ID}&mod=ay&yil=2026&ay=1`);
    expect(res.status).toBe(502);
    expect((await res.json()).error).toContain("elle");
  });
});
