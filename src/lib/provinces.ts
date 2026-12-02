import type { ClimateRegion } from "@prisma/client";

export interface Province {
  plate: number;
  name: string;
  /** İl merkezi koordinatı (yaklaşık) */
  latitude: number;
  longitude: number;
  /** TS 825'e göre önerilen derece-gün bölgesi; formda değiştirilebilir */
  region: ClimateRegion;
}

const R1: ClimateRegion = "BOLGE_1";
const R2: ClimateRegion = "BOLGE_2";
const R3: ClimateRegion = "BOLGE_3";
const R4: ClimateRegion = "BOLGE_4";

export const PROVINCES: Province[] = [
  { plate: 1, name: "Adana", latitude: 37.0, longitude: 35.32, region: R1 },
  { plate: 2, name: "Adıyaman", latitude: 37.76, longitude: 38.28, region: R2 },
  { plate: 3, name: "Afyonkarahisar", latitude: 38.76, longitude: 30.54, region: R3 },
  { plate: 4, name: "Ağrı", latitude: 39.72, longitude: 43.05, region: R4 },
  { plate: 5, name: "Amasya", latitude: 40.65, longitude: 35.83, region: R3 },
  { plate: 6, name: "Ankara", latitude: 39.93, longitude: 32.86, region: R3 },
  { plate: 7, name: "Antalya", latitude: 36.89, longitude: 30.71, region: R1 },
  { plate: 8, name: "Artvin", latitude: 41.18, longitude: 41.82, region: R2 },
  { plate: 9, name: "Aydın", latitude: 37.84, longitude: 27.84, region: R1 },
  { plate: 10, name: "Balıkesir", latitude: 39.65, longitude: 27.88, region: R2 },
  { plate: 11, name: "Bilecik", latitude: 40.14, longitude: 29.98, region: R3 },
  { plate: 12, name: "Bingöl", latitude: 38.88, longitude: 40.5, region: R3 },
  { plate: 13, name: "Bitlis", latitude: 38.4, longitude: 42.11, region: R4 },
  { plate: 14, name: "Bolu", latitude: 40.74, longitude: 31.61, region: R3 },
  { plate: 15, name: "Burdur", latitude: 37.72, longitude: 30.29, region: R3 },
  { plate: 16, name: "Bursa", latitude: 40.19, longitude: 29.06, region: R2 },
  { plate: 17, name: "Çanakkale", latitude: 40.15, longitude: 26.41, region: R2 },
  { plate: 18, name: "Çankırı", latitude: 40.6, longitude: 33.62, region: R3 },
  { plate: 19, name: "Çorum", latitude: 40.55, longitude: 34.95, region: R3 },
  { plate: 20, name: "Denizli", latitude: 37.78, longitude: 29.09, region: R2 },
  { plate: 21, name: "Diyarbakır", latitude: 37.91, longitude: 40.24, region: R3 },
  { plate: 22, name: "Edirne", latitude: 41.68, longitude: 26.56, region: R2 },
  { plate: 23, name: "Elazığ", latitude: 38.67, longitude: 39.22, region: R3 },
  { plate: 24, name: "Erzincan", latitude: 39.75, longitude: 39.49, region: R4 },
  { plate: 25, name: "Erzurum", latitude: 39.9, longitude: 41.27, region: R4 },
  { plate: 26, name: "Eskişehir", latitude: 39.78, longitude: 30.52, region: R3 },
  { plate: 27, name: "Gaziantep", latitude: 37.07, longitude: 37.38, region: R2 },
  { plate: 28, name: "Giresun", latitude: 40.91, longitude: 38.39, region: R2 },
  { plate: 29, name: "Gümüşhane", latitude: 40.46, longitude: 39.48, region: R3 },
  { plate: 30, name: "Hakkari", latitude: 37.58, longitude: 43.74, region: R4 },
  { plate: 31, name: "Hatay", latitude: 36.2, longitude: 36.16, region: R1 },
  { plate: 32, name: "Isparta", latitude: 37.76, longitude: 30.55, region: R3 },
  { plate: 33, name: "Mersin", latitude: 36.81, longitude: 34.64, region: R1 },
  { plate: 34, name: "İstanbul", latitude: 41.01, longitude: 28.98, region: R2 },
  { plate: 35, name: "İzmir", latitude: 38.42, longitude: 27.14, region: R1 },
  { plate: 36, name: "Kars", latitude: 40.6, longitude: 43.1, region: R4 },
  { plate: 37, name: "Kastamonu", latitude: 41.38, longitude: 33.78, region: R3 },
  { plate: 38, name: "Kayseri", latitude: 38.73, longitude: 35.49, region: R3 },
  { plate: 39, name: "Kırklareli", latitude: 41.73, longitude: 27.22, region: R2 },
  { plate: 40, name: "Kırşehir", latitude: 39.15, longitude: 34.17, region: R3 },
  { plate: 41, name: "Kocaeli", latitude: 40.77, longitude: 29.92, region: R2 },
  { plate: 42, name: "Konya", latitude: 37.87, longitude: 32.48, region: R3 },
  { plate: 43, name: "Kütahya", latitude: 39.42, longitude: 29.98, region: R3 },
  { plate: 44, name: "Malatya", latitude: 38.35, longitude: 38.31, region: R3 },
  { plate: 45, name: "Manisa", latitude: 38.61, longitude: 27.43, region: R2 },
  { plate: 46, name: "Kahramanmaraş", latitude: 37.58, longitude: 36.94, region: R2 },
  { plate: 47, name: "Mardin", latitude: 37.31, longitude: 40.74, region: R2 },
  { plate: 48, name: "Muğla", latitude: 37.22, longitude: 28.36, region: R1 },
  { plate: 49, name: "Muş", latitude: 38.74, longitude: 41.49, region: R4 },
  { plate: 50, name: "Nevşehir", latitude: 38.62, longitude: 34.71, region: R3 },
  { plate: 51, name: "Niğde", latitude: 37.97, longitude: 34.68, region: R3 },
  { plate: 52, name: "Ordu", latitude: 40.98, longitude: 37.88, region: R2 },
  { plate: 53, name: "Rize", latitude: 41.02, longitude: 40.52, region: R2 },
  { plate: 54, name: "Sakarya", latitude: 40.69, longitude: 30.44, region: R2 },
  { plate: 55, name: "Samsun", latitude: 41.29, longitude: 36.33, region: R2 },
  { plate: 56, name: "Siirt", latitude: 37.93, longitude: 41.94, region: R2 },
  { plate: 57, name: "Sinop", latitude: 42.03, longitude: 35.15, region: R2 },
  { plate: 58, name: "Sivas", latitude: 39.75, longitude: 37.02, region: R4 },
  { plate: 59, name: "Tekirdağ", latitude: 40.98, longitude: 27.51, region: R2 },
  { plate: 60, name: "Tokat", latitude: 40.31, longitude: 36.55, region: R3 },
  { plate: 61, name: "Trabzon", latitude: 41.0, longitude: 39.72, region: R2 },
  { plate: 62, name: "Tunceli", latitude: 39.11, longitude: 39.55, region: R3 },
  { plate: 63, name: "Şanlıurfa", latitude: 37.16, longitude: 38.8, region: R2 },
  { plate: 64, name: "Uşak", latitude: 38.68, longitude: 29.41, region: R3 },
  { plate: 65, name: "Van", latitude: 38.5, longitude: 43.38, region: R4 },
  { plate: 66, name: "Yozgat", latitude: 39.82, longitude: 34.81, region: R3 },
  { plate: 67, name: "Zonguldak", latitude: 41.45, longitude: 31.79, region: R2 },
  { plate: 68, name: "Aksaray", latitude: 38.37, longitude: 34.03, region: R3 },
  { plate: 69, name: "Bayburt", latitude: 40.26, longitude: 40.23, region: R4 },
  { plate: 70, name: "Karaman", latitude: 37.18, longitude: 33.22, region: R3 },
  { plate: 71, name: "Kırıkkale", latitude: 39.85, longitude: 33.51, region: R3 },
  { plate: 72, name: "Batman", latitude: 37.88, longitude: 41.13, region: R2 },
  { plate: 73, name: "Şırnak", latitude: 37.52, longitude: 42.46, region: R3 },
  { plate: 74, name: "Bartın", latitude: 41.63, longitude: 32.34, region: R2 },
  { plate: 75, name: "Ardahan", latitude: 41.11, longitude: 42.7, region: R4 },
  { plate: 76, name: "Iğdır", latitude: 39.92, longitude: 44.04, region: R3 },
  { plate: 77, name: "Yalova", latitude: 40.66, longitude: 29.27, region: R2 },
  { plate: 78, name: "Karabük", latitude: 41.2, longitude: 32.62, region: R3 },
  { plate: 79, name: "Kilis", latitude: 36.72, longitude: 37.12, region: R2 },
  { plate: 80, name: "Osmaniye", latitude: 37.07, longitude: 36.25, region: R1 },
  { plate: 81, name: "Düzce", latitude: 40.84, longitude: 31.16, region: R2 },
];

export const PROVINCE_NAMES = PROVINCES.map((p) => p.name);

export function findProvince(name: string | null | undefined): Province | undefined {
  if (!name) return undefined;
  return PROVINCES.find((p) => p.name === name);
}

/** Türkçe karakterleri sadeleştirip küçük harfe çevirir (eşleştirme için). */
export function normalizePlaceName(value: string): string {
  return value
    .toLocaleLowerCase("tr-TR")
    .replace(/ı/g, "i")
    .replace(/ğ/g, "g")
    .replace(/ü/g, "u")
    .replace(/ş/g, "s")
    .replace(/ö/g, "o")
    .replace(/ç/g, "c")
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .trim();
}
