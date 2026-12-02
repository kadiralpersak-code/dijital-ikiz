import { NextResponse } from "next/server";

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isValidUuid(value: string): boolean {
  return UUID_PATTERN.test(value);
}

export function unauthorizedResponse() {
  return NextResponse.json(
    { error: "Bu işlem için giriş yapmanız gerekiyor." },
    { status: 401 }
  );
}

export function notFoundResponse(message: string) {
  return NextResponse.json({ error: message }, { status: 404 });
}
