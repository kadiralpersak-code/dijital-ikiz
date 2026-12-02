/**
 * Referans değerleri düzenleyebilecek yöneticiler, ADMIN_EMAILS ortam değişkeninde
 * virgülle ayrılmış e-posta listesi olarak tanımlanır (gizli değildir).
 */
export function isAdminEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  const admins = (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return admins.includes(email.trim().toLowerCase());
}
