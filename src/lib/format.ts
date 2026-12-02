/** Sayıyı Türkçe biçimde (ondalık virgül, binlik nokta) ve sabit basamakla yazar. */
export function fmt(value: number, digits = 1): string {
  return value.toLocaleString("tr-TR", {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits,
  });
}

/**
 * İşaretli bir farkı Türkçe cümle parçasına çevirir:
 * pozitif → "12,5 kWh daha az", negatif → "3,1 kWh daha fazla".
 */
export function describeChange(saved: number, digits: number, unit: string): string {
  if (Math.abs(saved) < 0.5 * 10 ** -digits) return `değişim yok (0 ${unit})`;
  return saved > 0
    ? `${fmt(saved, digits)} ${unit} daha az`
    : `${fmt(Math.abs(saved), digits)} ${unit} daha fazla`;
}
