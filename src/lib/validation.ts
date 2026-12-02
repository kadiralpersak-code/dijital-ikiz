import { z } from "zod";
import { PROVINCE_NAMES } from "./provinces";

export const digitalDeviceSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, "Cihaz adı boş bırakılamaz.")
    .max(60, "Cihaz adı en fazla 60 karakter olabilir."),
  count: z.coerce
    .number()
    .int("Cihaz adedi tam sayı olmalıdır.")
    .min(1, "Cihaz adedi en az 1 olmalıdır.")
    .max(100, "Cihaz adedi en fazla 100 olabilir."),
  watt: z.coerce
    .number()
    .min(1, "Cihaz gücü en az 1 W olmalıdır.")
    .max(10000, "Cihaz gücü en fazla 10.000 W olabilir."),
  daily_hours: z.coerce
    .number()
    .min(0.1, "Günlük kullanım en az 0,1 saat olmalıdır.")
    .max(24, "Günlük kullanım en fazla 24 saat olabilir."),
});

export const classroomSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Sınıf adı en az 2 karakter olmalıdır.")
    .max(80, "Sınıf adı en fazla 80 karakter olabilir."),
  areaM2: z.coerce
    .number()
    .min(10, "Sınıf alanı en az 10 m² olmalıdır.")
    .max(1000, "Sınıf alanı en fazla 1000 m² olabilir."),
  ceilingHeightM: z.coerce
    .number()
    .min(2.0, "Tavan yüksekliği en az 2,0 m olmalıdır.")
    .max(8.0, "Tavan yüksekliği en fazla 8,0 m olabilir."),
  windowCount: z.coerce
    .number()
    .int("Pencere sayısı tam sayı olmalıdır.")
    .min(0, "Pencere sayısı negatif olamaz.")
    .max(40, "Pencere sayısı en fazla 40 olabilir."),
  singleWindowAreaM2: z.coerce
    .number()
    .min(0.2, "Tek pencere alanı en az 0,2 m² olmalıdır.")
    .max(20, "Tek pencere alanı en fazla 20 m² olabilir."),
  windowType: z.enum(["TEK_CAM", "CIFT_CAM", "ISICAM"], {
    message: "Geçerli bir cam türü seçin.",
  }),
  heatingStyle: z.enum(
    ["DOGALGAZ_KAZAN", "KOMUR", "ISI_POMPASI_KLIMA", "ELEKTRIKLI_ISITICI"],
    {
      message: "Geçerli bir ısınma stili seçin.",
    }
  ),
  lampCount: z.coerce
    .number()
    .int("Lamba sayısı tam sayı olmalıdır.")
    .min(0, "Lamba sayısı negatif olamaz.")
    .max(100, "Lamba sayısı en fazla 100 olabilir."),
  lampType: z.enum(["FLORESAN", "LED"], {
    message: "Geçerli bir lamba türü seçin.",
  }),
  lampDailyHours: z.coerce
    .number()
    .min(0, "Lamba günlük çalışma saati negatif olamaz.")
    .max(24, "Lamba günlük çalışma saati en fazla 24 olabilir."),
  digitalDevices: z.array(digitalDeviceSchema).max(20, "En fazla 20 cihaz eklenebilir."),
  studentCount: z.coerce
    .number()
    .int("Öğrenci sayısı tam sayı olmalıdır.")
    .min(0, "Öğrenci sayısı negatif olamaz.")
    .max(200, "Öğrenci sayısı en fazla 200 olabilir."),
  heatingHoursPerDay: z.coerce
    .number()
    .min(1, "Günlük ısıtma süresi en az 1 saat olmalıdır.")
    .max(24, "Günlük ısıtma süresi en fazla 24 saat olabilir."),
  floorPosition: z.enum(["ARA_KAT", "ZEMIN_KAT", "CATI_KATI", "TEK_KATLI"], {
    message: "Geçerli bir kat konumu seçin.",
  }),
  wallInsulation: z.enum(["YALITIMSIZ", "STANDART", "MANTOLAMALI"], {
    message: "Geçerli bir duvar yalıtımı seçin.",
  }),
  facadeOrientation: z.enum(["KUZEY", "DOGU", "GUNEY", "BATI"], {
    message: "Geçerli bir cephe yönü seçin.",
  }),
  climateRegion: z.enum(["BOLGE_1", "BOLGE_2", "BOLGE_3", "BOLGE_4"], {
    message: "Geçerli bir iklim bölgesi seçin.",
  }),
  province: z
    .string()
    .trim()
    .refine((v) => v === "" || PROVINCE_NAMES.includes(v), {
      message: "Listeden geçerli bir il seçin.",
    })
    .default(""),
  district: z
    .string()
    .trim()
    .max(60, "İlçe adı en fazla 60 karakter olabilir.")
    .default(""),
  actualMonthlyElectricKwh: z.coerce
    .number()
    .min(0, "Aylık elektrik tüketimi negatif olamaz.")
    .max(100000, "Aylık elektrik tüketimi 100.000 kWh değerini aşamaz."),
  actualMonthlyFuelAmount: z.coerce
    .number()
    .min(0, "Aylık yakıt tüketimi negatif olamaz.")
    .max(100000, "Aylık yakıt tüketimi 100.000 birimi aşamaz."),
});

export type ClassroomInput = z.infer<typeof classroomSchema>;

export const simulationRequestSchema = z.object({
  classroomId: z.string().uuid("Geçerli bir sınıf seçin."),
  outdoorTempC: z.coerce
    .number()
    .min(-30, "Dış sıcaklık en az -30 °C olabilir.")
    .max(40, "Dış sıcaklık en fazla 40 °C olabilir."),
  targetIndoorTempC: z.coerce
    .number()
    .min(15, "Hedef iç sıcaklık en az 15 °C olmalıdır.")
    .max(28, "Hedef iç sıcaklık en fazla 28 °C olabilir."),
  whatIf: z
    .object({
      upgradeToIsicam: z.boolean().default(false),
      upgradeToLed: z.boolean().default(false),
      lowerTempBy2C: z.boolean().default(false),
      lowerTempByC: z.coerce
        .number()
        .min(0, "Sıcaklık düşürme 0 °C'den az olamaz.")
        .max(4, "Sıcaklık en fazla 4 °C düşürülebilir.")
        .default(0),
      addWallInsulation: z.boolean().default(false),
      sealWindows: z.boolean().default(false),
      switchToHeatPump: z.boolean().default(false),
      motionSensorLighting: z.boolean().default(false),
      eliminateStandby: z.boolean().default(false),
    })
    .default({
      upgradeToIsicam: false,
      upgradeToLed: false,
      lowerTempBy2C: false,
      lowerTempByC: 0,
      addWallInsulation: false,
      sealWindows: false,
      switchToHeatPump: false,
      motionSensorLighting: false,
      eliminateStandby: false,
    }),
  prices: z
    .object({
      electricityTlPerKwh: z.coerce
        .number()
        .min(0.1, "Elektrik birim fiyatı en az 0,1 TL olmalıdır.")
        .max(100, "Elektrik birim fiyatı en fazla 100 TL olabilir."),
      fuelTlPerUnit: z.coerce
        .number()
        .min(0, "Yakıt birim fiyatı negatif olamaz.")
        .max(1000, "Yakıt birim fiyatı en fazla 1000 TL olabilir."),
    })
    .optional(),
});

export type SimulationRequestInput = z.infer<typeof simulationRequestSchema>;

export const energyBillSchema = z.object({
  year: z.coerce
    .number()
    .int("Yıl tam sayı olmalıdır.")
    .min(2015, "Yıl 2015'ten önce olamaz.")
    .max(2100, "Geçerli bir yıl girin."),
  month: z.coerce
    .number()
    .int("Ay tam sayı olmalıdır.")
    .min(1, "Geçerli bir ay seçin.")
    .max(12, "Geçerli bir ay seçin."),
  electricKwh: z.coerce
    .number()
    .min(0, "Elektrik tüketimi negatif olamaz.")
    .max(100000, "Elektrik tüketimi 100.000 kWh değerini aşamaz."),
  fuelAmount: z.coerce
    .number()
    .min(0, "Yakıt tüketimi negatif olamaz.")
    .max(100000, "Yakıt tüketimi 100.000 birimi aşamaz.")
    .default(0),
});

export type EnergyBillInput = z.infer<typeof energyBillSchema>;
