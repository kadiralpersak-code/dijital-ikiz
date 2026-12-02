import type { NextConfig } from "next";

const isDev = process.env.NODE_ENV !== "production";

/**
 * İçerik Güvenlik Politikası: yalnızca kendi alan adımızdan betik, stil, görsel
 * ve bağlantıya izin verilir. Next.js satır içi betikleri için 'unsafe-inline'
 * gereklidir; geliştirme modunda hızlı yenileme için 'unsafe-eval' eklenir.
 */
const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "font-src 'self' data:",
  "connect-src 'self'",
  "frame-ancestors 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "object-src 'none'",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=()",
  },
  {
    key: "Strict-Transport-Security",
    value: "max-age=63072000; includeSubDomains; preload",
  },
];

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // PDF kütüphanesi sunucuda paketlenmeden kullanılır; gömülü yazı tipleri
  // Vercel fonksiyonuna dahil edilir.
  // pdfkit, varsayılan Helvetica ölçülerini kendi klasöründeki standard-fonts/*.cjs
  // dosyalarından dinamik require ile yükler; paketlenirse veya iz dışında kalırsa
  // Vercel'de bulamaz ("Cannot load the standard font").
  serverExternalPackages: ["@react-pdf/renderer", "@react-pdf/font", "pdfkit"],
  outputFileTracingIncludes: {
    "/api/simulations/[id]/rapor": [
      "./src/assets/fonts/**",
      "./node_modules/pdfkit/js/data/**",
      "./node_modules/pdfkit/js/standard-fonts/**",
    ],
  },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
