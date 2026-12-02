import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth";

export async function GET() {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json(
      { error: "Oturum bulunamadı." },
      { status: 401 }
    );
  }
  return NextResponse.json({
    user: {
      userId: session.userId,
      email: session.email,
      fullName: session.fullName,
    },
  });
}
