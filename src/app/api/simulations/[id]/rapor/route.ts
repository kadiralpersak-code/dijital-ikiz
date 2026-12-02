import { prisma } from "@/lib/prisma";
import { getCurrentSession } from "@/lib/auth";
import { isValidUuid, notFoundResponse, unauthorizedResponse } from "@/lib/apiHelpers";
import { ENGINE_MODEL_VERSION, type WhatIfComparisonResult } from "@/lib/energyEngine";
import { toClassroomSnapshot, type ClassroomSnapshot } from "@/lib/classroomModel";
import { renderSimulationReport } from "@/lib/report/SimulationReport";
import { NextResponse } from "next/server";

// @react-pdf/renderer Node.js API'leri kullanır; Edge çalışma ortamında çalışmaz
export const runtime = "nodejs";

interface RouteContext {
  params: Promise<{ id: string }>;
}

/** Dosya adı için Türkçe karakterleri sadeleştirir. */
function asciiFileName(value: string): string {
  const map: Record<string, string> = { ç: "c", ğ: "g", ı: "i", ö: "o", ş: "s", ü: "u", Ç: "C", Ğ: "G", İ: "I", Ö: "O", Ş: "S", Ü: "U" };
  return value
    .replace(/[çğıöşüÇĞİÖŞÜ]/g, (ch) => map[ch] ?? ch)
    .replace(/[^A-Za-z0-9-]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60) || "sinif";
}

/**
 * Kayıtlı bir simülasyonun PDF raporu. Yeni hesaplama yapmaz, simülasyon hakkı harcamaz.
 * GET /api/simulations/<id>/rapor
 */
export async function GET(_request: Request, context: RouteContext) {
  const session = await getCurrentSession();
  if (!session) return unauthorizedResponse();

  const { id } = await context.params;
  if (!isValidUuid(id)) return notFoundResponse("Simülasyon bulunamadı.");

  const simulation = await prisma.simulation.findFirst({
    where: { id, userId: session.userId },
    include: { classroom: true },
  });
  if (!simulation) return notFoundResponse("Simülasyon bulunamadı.");

  const meta = simulation.scenarioMetadata as {
    comparison?: WhatIfComparisonResult;
    classroomSnapshot?: ClassroomSnapshot;
  } | null;

  if (!meta?.comparison || meta.comparison.modelVersion !== ENGINE_MODEL_VERSION) {
    return NextResponse.json(
      {
        error:
          "Bu simülasyon hesaplama modelinin eski bir sürümüyle kaydedildiği için rapor oluşturulamıyor. Simülasyonu yeniden çalıştırın.",
      },
      { status: 409 }
    );
  }

  try {
    const pdf = await renderSimulationReport({
      userName: session.fullName,
      generatedAt: new Date(),
      simulatedAt: simulation.createdAt,
      outdoorTempC: simulation.outdoorTempC,
      targetIndoorTempC: simulation.targetIndoorTempC,
      classroom: meta.classroomSnapshot ?? toClassroomSnapshot(simulation.classroom),
      classroomIsCurrent: !meta.classroomSnapshot,
      comparison: meta.comparison,
    });

    const date = simulation.createdAt.toISOString().slice(0, 10);
    const base = `EkoSinif-Rapor-${asciiFileName(simulation.classroom.name)}-${date}`;
    const utf8Name = encodeURIComponent(`EkoSınıf-Rapor-${simulation.classroom.name}-${date}.pdf`);

    return new Response(new Uint8Array(pdf), {
      headers: {
        "Content-Type": "application/pdf",
        "Content-Disposition": `attachment; filename="${base}.pdf"; filename*=UTF-8''${utf8Name}`,
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    console.error("PDF rapor hatası:", error);
    return NextResponse.json(
      { error: "Rapor oluşturulurken bir sunucu hatası oluştu." },
      { status: 500 }
    );
  }
}
