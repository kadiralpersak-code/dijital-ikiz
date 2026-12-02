import { NextResponse } from "next/server";
import { z } from "zod";
import { prisma } from "@/lib/prisma";
import { getCurrentSession } from "@/lib/auth";
import { notFoundResponse, unauthorizedResponse } from "@/lib/apiHelpers";
import { isAdminEmail } from "@/lib/admin";
import { findReferenceDefinition } from "@/lib/referenceValues";

interface RouteContext {
  params: Promise<{ key: string }>;
}

function forbidden() {
  return NextResponse.json(
    { error: "Referans değerleri yalnızca yöneticiler güncelleyebilir." },
    { status: 403 }
  );
}

const bodySchema = z.object({
  value: z.coerce.number({ message: "Geçerli bir sayı girin." }),
  source: z
    .string()
    .trim()
    .min(3, "Kaynağı en az 3 karakterle açıklayın.")
    .max(300, "Kaynak açıklaması en fazla 300 karakter olabilir."),
  sourceUrl: z
    .string()
    .trim()
    .max(500)
    .refine((v) => v === "" || /^https?:\/\/\S+$/.test(v), {
      message: "Kaynak bağlantısı http:// veya https:// ile başlamalıdır.",
    })
    .default(""),
  verified: z.boolean().default(false),
});

/** Bir referans değeri günceller (yalnızca yönetici). */
export async function PUT(request: Request, context: RouteContext) {
  const session = await getCurrentSession();
  if (!session) return unauthorizedResponse();
  if (!isAdminEmail(session.email)) return forbidden();

  const { key } = await context.params;
  const def = findReferenceDefinition(decodeURIComponent(key));
  if (!def) return notFoundResponse("Referans değer bulunamadı.");

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Geçersiz istek gövdesi." }, { status: 400 });
  }
  const parsed = bodySchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      { error: parsed.error.issues[0]?.message ?? "Bilgileri kontrol edin." },
      { status: 400 }
    );
  }
  const { value, source, sourceUrl, verified } = parsed.data;
  if (value < def.min || value > def.max) {
    return NextResponse.json(
      {
        error: `${def.label} ${def.min.toLocaleString("tr-TR")} ile ${def.max.toLocaleString("tr-TR")} ${def.unit} arasında olmalıdır.`,
      },
      { status: 400 }
    );
  }

  const data = {
    value,
    source,
    sourceUrl: sourceUrl || null,
    verified,
    updatedBy: session.fullName,
  };
  const row = await prisma.referenceValue.upsert({
    where: { key: def.key },
    create: { key: def.key, ...data },
    update: data,
  });
  return NextResponse.json({ reference: row });
}

/** Değeri koddaki varsayılana döndürür (yalnızca yönetici). */
export async function DELETE(_request: Request, context: RouteContext) {
  const session = await getCurrentSession();
  if (!session) return unauthorizedResponse();
  if (!isAdminEmail(session.email)) return forbidden();

  const { key } = await context.params;
  const def = findReferenceDefinition(decodeURIComponent(key));
  if (!def) return notFoundResponse("Referans değer bulunamadı.");

  await prisma.referenceValue.deleteMany({ where: { key: def.key } });
  return NextResponse.json({ message: "Varsayılan değere dönüldü." });
}
