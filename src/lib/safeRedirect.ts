/**
 * Giriş sonrası yönlendirme adresini yalnızca site içi yollarla sınırlar.
 * "//kotu.site" veya "/\\kotu.site" gibi açık yönlendirme denemelerini engeller.
 */
export function safeRedirectPath(value: string | null | undefined): string {
  if (!value) return "/panel";
  if (!value.startsWith("/") || value.startsWith("//") || value.startsWith("/\\")) {
    return "/panel";
  }
  return value;
}
