import { NextResponse } from "next/server";
import {
  clearSessionCookie,
  getCurrentSession,
  revokeAllSessions,
} from "@/lib/auth";

export async function POST() {
  const session = await getCurrentSession();
  // Sunucu tarafında oturumu iptal et: çerez kopyalanmış olsa bile artık geçersizdir
  if (session) {
    await revokeAllSessions(session.userId);
  }
  await clearSessionCookie();
  return NextResponse.json({ message: "Oturum başarıyla kapatıldı." });
}
