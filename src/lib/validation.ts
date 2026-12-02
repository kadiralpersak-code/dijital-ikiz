import { z } from "zod";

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
    })
    .default({
      upgradeToIsicam: false,
      upgradeToLed: false,
      lowerTempBy2C: false,
    }),
});

export type SimulationRequestInput = z.infer<typeof simulationRequestSchema>;
