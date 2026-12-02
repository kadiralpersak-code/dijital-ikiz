import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth";
import { getUserSimulationQuota } from "@/lib/quota";

export async function GET() {
  const session = await getCurrentSession();
  if (!session) {
    return NextResponse.json(
      { error: "Bu işlem için giriş yapmanız gerekiyor." },
      { status: 401 }
    );
  }

  const quota = await getUserSimulationQuota(session.userId);
  return NextResponse.json({ quota });
}
