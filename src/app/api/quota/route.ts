import { NextResponse } from "next/server";
import { getCurrentSession } from "@/lib/auth";
import { unauthorizedResponse } from "@/lib/apiHelpers";
import { getUserSimulationQuota } from "@/lib/quota";

export async function GET() {
  const session = await getCurrentSession();
  if (!session) return unauthorizedResponse();

  const quota = await getUserSimulationQuota(session.userId);
  return NextResponse.json({ quota });
}
