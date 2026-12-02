/** Sayıyı Türkçe biçimde (ondalık virgül, binlik nokta) ve sabit basamakla yazar. */
export function fmt(value: number, digits = 1): string {
  return value.toLocaleString("tr-TR", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}
