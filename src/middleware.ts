import { NextResponse } from "next/server";
import type { NextRequest } from "next/server";
import { jwtVerify } from "jose";

const SESSION_COOKIE_NAME = "ekosinif_session";

const PROTECTED_PREFIXES = ["/panel", "/siniflar", "/simulasyon", "/referans"];
const AUTH_PAGES = ["/giris", "/kayit"];

async function isValidToken(token: string): Promise<boolean> {
  const secret = process.env.AUTH_SECRET;
  if (!secret) return false;
  try {
    await jwtVerify(token, new TextEncoder().encode(secret));
    return true;
  } catch {
    return false;
  }
}

const MUTATING_METHODS = new Set(["POST", "PUT", "PATCH", "DELETE"]);

/**
 * CSRF koruması: veri değiştiren API isteklerinde Origin başlığı varsa sitenin
 * kendi adresiyle eşleşmelidir. Böylece başka bir site, kullanıcının çerezini
 * kullanarak işlem yaptıramaz.
 */
function isCrossOriginMutation(request: NextRequest): boolean {
  if (!MUTATING_METHODS.has(request.method)) return false;
  const origin = request.headers.get("origin");
  if (!origin) return false;
  try {
    return new URL(origin).host !== request.nextUrl.host;
  } catch {
    return true;
  }
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;

  if (pathname.startsWith("/api/")) {
    if (isCrossOriginMutation(request)) {
      return NextResponse.json(
        { error: "Bu isteğe izin verilmiyor (farklı kaynak)." },
        { status: 403 }
      );
    }
    return NextResponse.next();
  }
  const token = request.cookies.get(SESSION_COOKIE_NAME)?.value;

  const isProtected = PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`)
  );
  const isAuthPage = AUTH_PAGES.includes(pathname);

  if (isProtected) {
    if (!token || !(await isValidToken(token))) {
      const loginUrl = new URL("/giris", request.url);
      loginUrl.searchParams.set("yonlendir", pathname);
      return NextResponse.redirect(loginUrl);
    }
    return NextResponse.next();
  }

  if (isAuthPage && token && (await isValidToken(token))) {
    return NextResponse.redirect(new URL("/panel", request.url));
  }

  return NextResponse.next();
}

export const config = {
  matcher: [
    "/api/:path*",
    "/panel/:path*",
    "/siniflar/:path*",
    "/simulasyon/:path*",
    "/referans/:path*",
    "/giris",
    "/kayit",
  ],
};
