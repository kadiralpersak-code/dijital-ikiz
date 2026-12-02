import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentSession } from "@/lib/auth";
import { unauthorizedResponse } from "@/lib/apiHelpers";
import { MONTH_NAMES } from "@/lib/constants";
import {
  fetchCurrentTemperature,
  fetchMonthlyMeanTemperature,
  WEATHER_ATTRIBUTION,
  WeatherError,
} from "@/lib/weather";

const querySchema = z.discriminatedUnion("mod", [
  z.object({
    sinif: z.string().uuid("Geçerli bir sınıf seçin."),
    mod: z.literal("anlik"),
  }),
  z.object({
    sinif: z.string().uuid("Geçerli bir sınıf seçin."),
    mod: z.literal("ay"),
    yil: z.coerce.number().int().min(1950, "Geçerli bir yıl girin.").max(2100),
    ay: z.coerce.number().int().min(1, "Geçerli bir ay seçin.").max(12),
  }),
]);

/**
 * Sınıfın konumu için dış hava sıcaklığını döner. Simülasyon hakkı harcamaz.
 * GET /api/weather?sinif=<id>&mod=anlik
 * GET /api/weather?sinif=<id>&mod=ay&yil=2026&ay=1
 */
export async function GET(request: Request) {
  const session = await getCurrentSession();
  if (!session) return unauthorizedResponse();

  const params = Object.fromEntries(new URL(request.url).searchParams);
  const parsed = querySchema.safeParse(params);
  if (!parsed.success) {
    const firstError = parsed.error.issues[0]?.message ?? "Parametreleri kontrol edin.";
    return NextResponse.json({ error: firstError }, { status: 400 });
  }
  const query = parsed.data;

  const classroom = await prisma.classroom.findFirst({
    where: { id: query.sinif, userId: session.userId },
    select: { province: true, district: true, latitude: true, longitude: true },
  });
  if (!classroom) {
    return NextResponse.json(
      { error: "Sınıf bulunamadı veya erişim yetkiniz yok." },
      { status: 404 }
    );
  }
  if (classroom.latitude === null || classroom.longitude === null) {
    return NextResponse.json(
      { error: "Bu sınıf için il seçilmemiş. Sınıfı düzenleyip il ekleyin." },
      { status: 400 }
    );
  }

  const coords = { latitude: classroom.latitude, longitude: classroom.longitude };
  const place = [classroom.district, classroom.province].filter(Boolean).join(", ");

  try {
    if (query.mod === "anlik") {
      const temperatureC = await fetchCurrentTemperature(coords);
      return NextResponse.json({
        temperatureC,
        description: `${place} için anlık sıcaklık`,
        attribution: WEATHER_ATTRIBUTION,
      });
    }

    const temperatureC = await fetchMonthlyMeanTemperature(coords, query.yil, query.ay);
    if (temperatureC === null) {
      return NextResponse.json(
        { error: "Bu ay için henüz ölçüm verisi yok (veriler birkaç gün gecikmeli yayınlanır)." },
        { status: 404 }
      );
    }
    return NextResponse.json({
      temperatureC,
      description: `${place} için ${MONTH_NAMES[query.ay - 1]} ${query.yil} ortalaması`,
      attribution: WEATHER_ATTRIBUTION,
    });
  } catch (error) {
    if (!(error instanceof WeatherError)) {
      console.error("Hava durumu hatası:", error);
    }
    return NextResponse.json(
      { error: "Hava durumu servisine ulaşılamadı. Sıcaklığı elle girebilirsiniz." },
      { status: 502 }
    );
  }
}
