import path from "path";
import {
  Document,
  Font,
  Page,
  StyleSheet,
  Text,
  View,
  renderToBuffer,
} from "@react-pdf/renderer";
import type { WhatIfComparisonResult } from "@/lib/energyEngine";
import type { ClassroomSnapshot } from "@/lib/classroomModel";
import { buildCalculationSteps } from "@/lib/calculationSteps";
import {
  CLIMATE_REGION_LABELS,
  FACADE_ORIENTATION_LABELS,
  FLOOR_POSITION_LABELS,
  HEATING_STYLE_LABELS,
  LAMP_TYPE_LABELS,
  WALL_INSULATION_LABELS,
  WINDOW_TYPE_LABELS,
} from "@/lib/constants";
import { describeChange, fmt } from "@/lib/format";

// PDF'in standart yazı tiplerinde ğ, ş, ı, İ yoktur; Inter gömülür (SIL OFL 1.1).
const FONT_DIR = path.join(process.cwd(), "src", "assets", "fonts");
Font.register({
  family: "Inter",
  fonts: [
    { src: path.join(FONT_DIR, "Inter_400Regular.ttf"), fontWeight: 400 },
    { src: path.join(FONT_DIR, "Inter_600SemiBold.ttf"), fontWeight: 600 },
    { src: path.join(FONT_DIR, "Inter_700Bold.ttf"), fontWeight: 700 },
  ],
});
// Uzun Türkçe kelimelerin yanlış yerden bölünmesini engelle
Font.registerHyphenationCallback((word) => [word]);

const C = {
  eco: "#059669",
  ecoLight: "#ECFDF5",
  navy: "#0F172A",
  line: "#E2E8F0",
  muted: "#64748B",
  soft: "#F8FAFC",
  warn: "#D97706",
  warnLight: "#FFFBEB",
  danger: "#DC2626",
  dangerLight: "#FEF2F2",
  violet: "#7C3AED",
  air: "#0891B2",
};

const s = StyleSheet.create({
  page: {
    fontFamily: "Inter",
    fontSize: 9.5,
    color: C.navy,
    paddingTop: 36,
    paddingBottom: 52,
    paddingHorizontal: 36,
    // Not: sayfa düzeyinde lineHeight, @react-pdf'te render ile üretilen sayfa
    // numarasını görünmez yapıyor; satır aralığı metin stillerinde verilir.
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingBottom: 10,
    borderBottomWidth: 2,
    borderBottomColor: C.eco,
  },
  brand: { flexDirection: "row", alignItems: "center" },
  logo: {
    width: 22,
    height: 22,
    borderRadius: 5,
    backgroundColor: C.eco,
    color: "#FFFFFF",
    fontWeight: 700,
    fontSize: 11,
    textAlign: "center",
    paddingTop: 4,
    marginRight: 7,
  },
  brandName: { fontSize: 13, fontWeight: 700 },
  brandSub: { fontSize: 7.5, color: C.muted },
  headerRight: { textAlign: "right", fontSize: 8, color: C.muted },
  title: { fontSize: 17, fontWeight: 700, marginTop: 14, lineHeight: 1.2 },
  subtitle: { fontSize: 9.5, color: C.muted, marginTop: 4, lineHeight: 1.4 },
  h2: { fontSize: 11.5, fontWeight: 700, marginTop: 16, marginBottom: 6 },
  note: { fontSize: 7.5, color: C.muted, lineHeight: 1.4 },
  grid2: { flexDirection: "row", flexWrap: "wrap" },
  kv: {
    width: "50%",
    flexDirection: "row",
    paddingVertical: 3,
    borderBottomWidth: 0.5,
    borderBottomColor: C.line,
  },
  kvKey: { width: "46%", color: C.muted },
  kvVal: { width: "54%", fontWeight: 600, paddingRight: 6 },
  kpiRow: { flexDirection: "row", marginTop: 4 },
  kpi: {
    flex: 1,
    borderWidth: 1,
    borderColor: C.line,
    borderRadius: 6,
    padding: 8,
    marginRight: 6,
  },
  kpiLabel: { fontSize: 7.5, color: C.muted },
  kpiValue: { fontSize: 13, fontWeight: 700, marginTop: 2 },
  kpiHint: { fontSize: 7, color: C.muted, marginTop: 2 },
  callout: { borderRadius: 6, padding: 10, marginTop: 12, borderWidth: 1 },
  calloutTitle: { fontWeight: 700, marginBottom: 3 },
  barRow: { flexDirection: "row", alignItems: "center", marginBottom: 4 },
  barLabel: { width: 120, fontSize: 8.5 },
  barTrack: { flex: 1, height: 9, backgroundColor: C.soft, borderRadius: 2 },
  barValue: { width: 62, textAlign: "right", fontSize: 8.5 },
  table: { borderWidth: 1, borderColor: C.line, borderRadius: 4 },
  tr: { flexDirection: "row", borderBottomWidth: 0.5, borderBottomColor: C.line },
  th: {
    backgroundColor: C.soft,
    fontWeight: 700,
    fontSize: 8,
    paddingVertical: 4,
    paddingHorizontal: 5,
  },
  td: { fontSize: 8.5, paddingVertical: 3.5, paddingHorizontal: 5 },
  step: {
    borderWidth: 1,
    borderColor: C.line,
    borderRadius: 5,
    paddingVertical: 5,
    paddingHorizontal: 7,
    marginBottom: 5,
    backgroundColor: C.soft,
  },
  stepTitle: { fontWeight: 700, fontSize: 9 },
  stepFormula: { color: C.violet, fontSize: 8.5, marginTop: 1 },
  stepCalc: { fontSize: 8.5, marginTop: 1 },
  stepWhy: { fontSize: 7.8, color: C.muted, marginTop: 2, lineHeight: 1.35 },
  footerLine: {
    position: "absolute",
    bottom: 34,
    left: 36,
    right: 36,
    height: 0.5,
    backgroundColor: C.line,
  },
  footerNote: { position: "absolute", bottom: 22, left: 36, width: 420, fontSize: 7, color: C.muted },
  footerPage: {
    position: "absolute",
    bottom: 22,
    left: 36,
    right: 36,
    fontSize: 7,
    color: C.muted,
    textAlign: "right",
  },
});

export interface SimulationReportData {
  userName: string;
  generatedAt: Date;
  simulatedAt: Date;
  outdoorTempC: number;
  targetIndoorTempC: number;
  classroom: ClassroomSnapshot;
  /** true ise sınıf bilgileri simülasyon anına değil, raporun oluşturulduğu ana aittir */
  classroomIsCurrent: boolean;
  comparison: WhatIfComparisonResult;
}

const SEASON_WIDTHS = ["15%", "13%", "11%", "11%", "11%", "39%"];

const tl = (v: number) => `${fmt(v, 0)} TL`;
const dateTr = (d: Date) =>
  d.toLocaleString("tr-TR", { dateStyle: "long", timeStyle: "short", timeZone: "Europe/Istanbul" });

function KeyValue({ k, v }: { k: string; v: string }) {
  return (
    <View style={s.kv}>
      <Text style={s.kvKey}>{k}</Text>
      <Text style={s.kvVal}>{v}</Text>
    </View>
  );
}

function Kpi({ label, value, hint, color }: { label: string; value: string; hint?: string; color: string }) {
  return (
    <View style={s.kpi}>
      <Text style={s.kpiLabel}>{label}</Text>
      <Text style={[s.kpiValue, { color }]}>{value}</Text>
      {hint ? <Text style={s.kpiHint}>{hint}</Text> : null}
    </View>
  );
}

function Bars({ items, unit }: { items: { label: string; value: number; color: string }[]; unit: string }) {
  const max = Math.max(1, ...items.map((i) => i.value));
  return (
    <View>
      {items.map((i) => (
        <View key={i.label} style={s.barRow}>
          <Text style={s.barLabel}>{i.label}</Text>
          <View style={s.barTrack}>
            <View
              style={{
                width: `${Math.max(1, (i.value / max) * 100)}%`,
                height: 9,
                backgroundColor: i.color,
                borderRadius: 2,
              }}
            />
          </View>
          <Text style={s.barValue}>
            {fmt(i.value, 0)} {unit}
          </Text>
        </View>
      ))}
    </View>
  );
}

function Table({
  columns,
  rows,
  widths,
}: {
  columns: string[];
  rows: string[][];
  widths: string[];
}) {
  return (
    <View style={s.table}>
      <View style={s.tr}>
        {columns.map((c, i) => (
          <Text key={c} style={[s.th, { width: widths[i], textAlign: i === 0 ? "left" : "right" }]}>
            {c}
          </Text>
        ))}
      </View>
      {rows.map((r, ri) => (
        <View key={ri} style={[s.tr, ri === rows.length - 1 ? { borderBottomWidth: 0 } : {}]}>
          {r.map((cell, i) => (
            <Text key={i} style={[s.td, { width: widths[i], textAlign: i === 0 ? "left" : "right" }]}>
              {cell}
            </Text>
          ))}
        </View>
      ))}
    </View>
  );
}

function Header({ data }: { data: SimulationReportData }) {
  return (
    <View style={s.header}>
      <View style={s.brand}>
        <Text style={s.logo}>E</Text>
        <View>
          <Text style={s.brandName}>EkoSınıf İkiz</Text>
          <Text style={s.brandSub}>Okul Enerji ve Isı Kaybı Dijital İkiz Platformu</Text>
        </View>
      </View>
      <View>
        <Text style={s.headerRight}>Simülasyon Raporu</Text>
        <Text style={s.headerRight}>{dateTr(data.generatedAt)}</Text>
      </View>
    </View>
  );
}

/** Her sayfanın altındaki çizgi, model notu ve sayfa numarası (ayrı sabit öğeler). */
function Footer() {
  return (
    <>
      <View style={s.footerLine} fixed />
      <Text style={s.footerNote} fixed>
        EkoSınıf İkiz • Sadeleştirilmiş kararlı hâl modeli (TS 825 yaklaşımı); sonuçlar eğitim
        amaçlı tahmindir.
      </Text>
      <Text
        style={s.footerPage}
        fixed
        render={({ pageNumber, totalPages }) => `Sayfa ${pageNumber} / ${totalPages}`}
      />
    </>
  );
}

function deviationColors(severity: string) {
  if (severity === "CRITICAL") return { bg: C.dangerLight, border: "#FECACA", fg: C.danger };
  if (severity === "WARNING") return { bg: C.warnLight, border: "#FDE68A", fg: C.warn };
  return { bg: C.ecoLight, border: "#A7F3D0", fg: C.eco };
}

export function SimulationReport({ data }: { data: SimulationReportData }) {
  const { comparison: cmp, classroom: c } = data;
  const base = cmp.baseline;
  const active = cmp.hasWhatIf ? cmp.improved : cmp.baseline;
  const devices = c.digitalDevices.length
    ? c.digitalDevices.map((d) => `${d.count}× ${d.name} (${d.watt} W)`).join(", ")
    : "Yok";
  const location = [c.district, c.province].filter(Boolean).join(", ");
  const colors = deviationColors(base.deviationSeverity);
  const fuel = HEATING_STYLE_LABELS[c.heatingStyle].fuel;
  const steps = buildCalculationSteps(active);

  const lossBars = [
    { label: "Pencere", value: active.windowHeatLossW, color: C.danger },
    { label: "Dış duvar", value: active.wallHeatLossW, color: C.violet },
    { label: "Çatı", value: active.roofHeatLossW, color: "#A78BFA" },
    { label: "Döşeme", value: active.floorHeatLossW, color: "#C4B5FD" },
    { label: "Taze hava (öğrenci)", value: active.occupancyVentilationHeatLossW, color: C.air },
    { label: "Sızıntı (doğrama)", value: active.infiltrationHeatLossW, color: "#67E8F9" },
  ].filter((b) => b.value > 0);

  const gainBars = [
    { label: "Öğrenciler", value: active.peopleHeatGainW, color: C.eco },
    { label: "Lamba ve cihaz", value: active.equipmentHeatGainW, color: C.warn },
    { label: "Güneş", value: active.solarHeatGainW, color: "#FACC15" },
  ].filter((b) => b.value > 0);

  const seasonMax = Math.max(1, ...cmp.baselineSeason.months.map((m) => m.totalKwh));

  return (
    <Document
      title={`EkoSınıf İkiz — ${c.name} Simülasyon Raporu`}
      author="EkoSınıf İkiz"
      subject={cmp.scenarioLabel}
      language="tr"
    >
      {/* SAYFA 1 — Sınıf, koşullar ve sonuç özeti */}
      <Page size="A4" style={s.page}>
        <Header data={data} />

        <Text style={s.title}>{c.name}</Text>
        <Text style={s.subtitle}>
          Senaryo: {cmp.scenarioLabel} • Dış {fmt(data.outdoorTempC, 1)} °C → İç{" "}
          {fmt(data.targetIndoorTempC, 1)} °C • Simülasyon: {dateTr(data.simulatedAt)} •
          Hazırlayan: {data.userName}
        </Text>

        <Text style={s.h2}>Sınıfın Dijital İkizi</Text>
        <View style={s.grid2}>
          <KeyValue k="Alan / tavan" v={`${fmt(c.areaM2, 1)} m² / ${fmt(c.ceilingHeightM, 1)} m`} />
          <KeyValue k="Hacim" v={`${fmt(base.volumeM3, 1)} m³`} />
          <KeyValue
            k="Pencereler"
            v={`${c.windowCount} × ${fmt(c.singleWindowAreaM2, 1)} m² ${WINDOW_TYPE_LABELS[c.windowType].label}`}
          />
          <KeyValue k="Pencere yönü" v={FACADE_ORIENTATION_LABELS[c.facadeOrientation].label} />
          <KeyValue k="Duvar yalıtımı" v={WALL_INSULATION_LABELS[c.wallInsulation].label} />
          <KeyValue k="Kat konumu" v={FLOOR_POSITION_LABELS[c.floorPosition].label} />
          <KeyValue k="Konum" v={location || "Belirtilmedi"} />
          <KeyValue k="İklim bölgesi" v={CLIMATE_REGION_LABELS[c.climateRegion].label} />
          <KeyValue k="Isınma" v={HEATING_STYLE_LABELS[c.heatingStyle].label} />
          <KeyValue k="Isıtma süresi" v={`${fmt(c.heatingHoursPerDay, 1)} saat/gün`} />
          <KeyValue k="Öğrenci sayısı" v={String(c.studentCount)} />
          <KeyValue
            k="Aydınlatma"
            v={`${c.lampCount} × ${LAMP_TYPE_LABELS[c.lampType].label}, ${fmt(c.lampDailyHours, 1)} sa/gün`}
          />
        </View>
        <Text style={[s.note, { marginTop: 4 }]}>Cihazlar: {devices}</Text>
        {data.classroomIsCurrent && (
          <Text style={[s.note, { marginTop: 2 }]}>
            Not: Bu simülasyon sınıf bilgilerinin kaydedilmesinden önce yapıldığı için tablo,
            sınıfın güncel bilgilerini gösterir.
          </Text>
        )}

        <Text style={s.h2}>Sonuç Özeti ({cmp.hasWhatIf ? "senaryo uygulanmış" : "mevcut durum"})</Text>
        <View style={s.kpiRow}>
          <Kpi
            label="Toplam ısı kaybı"
            value={`${fmt(active.conductionHeatLossW + active.ventilationHeatLossW, 0)} W`}
            hint={`Kullanılabilir kazanç: ${fmt(active.internalHeatGainW, 0)} W`}
            color={C.danger}
          />
          <Kpi
            label="Aylık enerji"
            value={`${fmt(active.estimatedMonthlyTotalKwh, 0)} kWh`}
            hint={`Isıtma ${fmt(active.estimatedMonthlyHeatingKwh, 0)} • Elektrik ${fmt(active.estimatedMonthlyElectricKwh, 0)}`}
            color={C.navy}
          />
          <Kpi
            label="Aylık karbon"
            value={`${fmt(active.monthlyCo2Kg, 1)} kg CO₂`}
            hint={`Eğitim yılı: ${fmt(active.annualCo2Kg, 0)} kg`}
            color={C.eco}
          />
          <View style={[s.kpi, { marginRight: 0 }]}>
            <Text style={s.kpiLabel}>Aylık maliyet</Text>
            <Text style={[s.kpiValue, { color: C.warn }]}>
              {tl(cmp.hasWhatIf ? cmp.cost.improvedMonthlyTl : cmp.cost.baselineMonthlyTl)}
            </Text>
            <Text style={s.kpiHint}>
              Eğitim yılı: {tl(cmp.hasWhatIf ? cmp.cost.improvedSeasonTl : cmp.cost.baselineSeasonTl)}
            </Text>
          </View>
        </View>

        <View style={[s.callout, { backgroundColor: colors.bg, borderColor: colors.border }]}>
          <Text style={[s.calloutTitle, { color: colors.fg }]}>
            Gerçek Fatura ile Model Karşılaştırması
          </Text>
          <Text>
            Gerçek tüketim {fmt(base.actualMonthlyEnergyKwh, 0)} kWh/ay, model (mevcut durum){" "}
            {fmt(base.estimatedMonthlyTotalKwh, 0)} kWh/ay.
            {fuel ? "" : " Isınma elektrikli olduğu için ısıtma, elektrik faturasına dahildir."}
          </Text>
          <Text style={{ marginTop: 3 }}>{base.deviationDiagnosis}</Text>
        </View>

        <Text style={s.h2}>Isı Kayıpları ve Kazançları (W)</Text>
        <Bars items={lossBars} unit="W" />
        <View style={{ height: 6 }} />
        <Bars items={gainBars} unit="W" />
        <Text style={[s.note, { marginTop: 4 }]}>
          Net ısıtma gücü = kayıplar − kullanılabilir kazanç = {fmt(active.netHeatingPowerW, 0)} W
        </Text>

        <Footer />
      </Page>

      {/* SAYFA 2 — Senaryo, maliyet ve eğitim yılı */}
      <Page size="A4" style={s.page}>
        <Header data={data} />

        {cmp.hasWhatIf ? (
          <>
            <Text style={s.h2}>Senaryo Karşılaştırması: {cmp.scenarioLabel}</Text>
            <Table
              columns={["Gösterge", "Mevcut durum", "Senaryo", "Fark"]}
              widths={["37%", "21%", "21%", "21%"]}
              rows={[
                ["Aylık ısıtma (kWh)", cmp.baseline.estimatedMonthlyHeatingKwh, cmp.improved.estimatedMonthlyHeatingKwh, 1],
                ["Aylık elektrik (kWh)", cmp.baseline.estimatedMonthlyElectricKwh, cmp.improved.estimatedMonthlyElectricKwh, 1],
                ["Aylık toplam (kWh)", cmp.baseline.estimatedMonthlyTotalKwh, cmp.improved.estimatedMonthlyTotalKwh, 1],
                ["Aylık karbon (kg CO₂)", cmp.baseline.monthlyCo2Kg, cmp.improved.monthlyCo2Kg, 1],
                ["Eğitim yılı enerji (kWh)", cmp.baselineSeason.totalKwh, cmp.improvedSeason.totalKwh, 0],
                ["Eğitim yılı karbon (kg CO₂)", cmp.baselineSeason.co2Kg, cmp.improvedSeason.co2Kg, 0],
                ["Eğitim yılı maliyet (TL)", cmp.cost.baselineSeasonTl, cmp.cost.improvedSeasonTl, 0],
              ].map(([label, a, b, d]) => [
                label as string,
                fmt(a as number, d as number),
                fmt(b as number, d as number),
                fmt((b as number) - (a as number), d as number),
              ])}
            />

            <View style={[s.callout, { backgroundColor: C.ecoLight, borderColor: "#A7F3D0" }]}>
              <Text style={[s.calloutTitle, { color: C.eco }]}>Mevcut Duruma Göre Fark</Text>
              <Text>
                Bu dış sıcaklıkta aylık {describeChange(cmp.monthlySavedKwh, 1, "kWh")}. Eğitim yılı
                boyunca {describeChange(cmp.annualSavedKwh, 0, "kWh")} enerji,{" "}
                {describeChange(cmp.annualSavedCo2Kg, 0, "kg CO₂")} karbon ve{" "}
                {describeChange(cmp.cost.annualSavedTl, 0, "TL")} maliyet.
              </Text>
              {cmp.monthlySavedKwh < 0 && (
                <Text style={{ marginTop: 3 }}>
                  Kışın lamba ve cihazların ısısı azalınca eksik kalan ısıyı ısıtıcı karşılar; bu
                  yüzden soğuk aylarda toplam tüketim artabilir.
                </Text>
              )}
              <Text style={{ marginTop: 3 }}>
                Tahmini yatırım: {tl(cmp.cost.investmentTl)} •{" "}
                {cmp.cost.investmentTl === 0
                  ? "Yatırım gerektirmeyen davranış değişikliği."
                  : cmp.cost.paybackYears === null
                    ? "Bu senaryo yıllık enerji maliyetini düşürmüyor; yatırım geri ödemez."
                    : `Geri ödeme süresi: ${fmt(cmp.cost.paybackYears, 1)} yıl`}
              </Text>
            </View>

            {cmp.cost.investmentItems.length > 0 && (
              <>
                <Text style={s.h2}>Yatırım Kalemleri</Text>
                <Table
                  columns={["Kalem", "Tutar"]}
                  widths={["70%", "30%"]}
                  rows={cmp.cost.investmentItems.map((i) => [i.label, tl(i.tl)])}
                />
              </>
            )}
          </>
        ) : (
          <>
            <Text style={s.h2}>Maliyet</Text>
            <Text>
              Mevcut durumda aylık enerji maliyeti {tl(cmp.cost.baselineMonthlyTl)}, eğitim yılı
              boyunca {tl(cmp.cost.baselineSeasonTl)}. Tasarruf potansiyelini görmek için
              simülasyonu bir &quot;Ne Olurdu?&quot; senaryosuyla çalıştırın.
            </Text>
          </>
        )}
        <Text style={[s.note, { marginTop: 4 }]}>
          Birim fiyatlar: elektrik {fmt(cmp.cost.prices.electricityTlPerKwh, 2)} TL/kWh
          {fuel && cmp.cost.prices.fuelTlPerUnit > 0
            ? `, ${fuel.label.toLocaleLowerCase("tr-TR")} ${fmt(cmp.cost.prices.fuelTlPerUnit, 2)} TL/${fuel.unit}`
            : ""}
          . Yatırım maliyetleri yaklaşık piyasa değerleridir.
        </Text>

        <Text style={s.h2}>Eğitim Yılı Aylık Tahmin (mevcut durum)</Text>
        <View style={s.table} wrap={false}>
          <View style={s.tr}>
            {["Ay", "Dış ort.", "Isıtma", "Elektrik", "Toplam"].map((h, i) => (
              <Text
                key={h}
                style={[s.th, { width: SEASON_WIDTHS[i], textAlign: i === 0 ? "left" : "right" }]}
              >
                {h}
              </Text>
            ))}
            <Text style={[s.th, { width: SEASON_WIDTHS[5] }]}>Isıtma ■ / Elektrik ■ (kWh)</Text>
          </View>
          {cmp.baselineSeason.months.map((m, ri) => (
            <View
              key={m.key}
              style={[s.tr, ri === cmp.baselineSeason.months.length - 1 ? { borderBottomWidth: 0 } : {}]}
            >
              <Text style={[s.td, { width: SEASON_WIDTHS[0] }]}>
                {m.weight < 1 ? `${m.label} (½)` : m.label}
              </Text>
              <Text style={[s.td, { width: SEASON_WIDTHS[1], textAlign: "right" }]}>
                {fmt(m.outdoorTempC, 1)} °C
              </Text>
              <Text style={[s.td, { width: SEASON_WIDTHS[2], textAlign: "right" }]}>
                {fmt(m.heatingKwh, 0)}
              </Text>
              <Text style={[s.td, { width: SEASON_WIDTHS[3], textAlign: "right" }]}>
                {fmt(m.electricKwh, 0)}
              </Text>
              <Text style={[s.td, { width: SEASON_WIDTHS[4], textAlign: "right", fontWeight: 600 }]}>
                {fmt(m.totalKwh, 0)}
              </Text>
              <View
                style={{
                  width: SEASON_WIDTHS[5],
                  flexDirection: "row",
                  alignItems: "center",
                  paddingHorizontal: 5,
                }}
              >
                <View style={{ width: `${(m.heatingKwh / seasonMax) * 100}%`, height: 7, backgroundColor: C.warn }} />
                <View style={{ width: `${(m.electricKwh / seasonMax) * 100}%`, height: 7, backgroundColor: C.navy }} />
              </View>
            </View>
          ))}
        </View>
        <Text style={[s.note, { marginTop: 4 }]}>
          Toplam: {fmt(cmp.baselineSeason.totalKwh, 0)} kWh • {fmt(cmp.baselineSeason.co2Kg, 0)} kg CO₂ •{" "}
          {tl(cmp.cost.baselineSeasonTl)}. Aylık sıcaklıklar{" "}
          {CLIMATE_REGION_LABELS[c.climateRegion].label.toLocaleLowerCase("tr-TR")} için uzun yıllar
          ortalamasıdır; Eylül ve Haziran yarım ay sayılır. Turuncu: ısıtma, lacivert: elektrik.
        </Text>

        <Footer />
      </Page>

      {/* SAYFA 3 — Adım adım hesap */}
      <Page size="A4" style={s.page}>
        <Header data={data} />
        <Text style={s.h2}>Nasıl Hesapladık? ({cmp.hasWhatIf ? "senaryo" : "mevcut durum"})</Text>
        {steps.map((step) => (
          <View key={step.title} style={s.step} wrap={false}>
            <Text style={s.stepTitle}>{step.title}</Text>
            <Text style={s.stepFormula}>{step.formula}</Text>
            <Text style={s.stepCalc}>{step.calculation}</Text>
            <Text style={s.stepWhy}>Neden önemli? {step.why}</Text>
          </View>
        ))}
        <Text style={[s.note, { marginTop: 4 }]}>
          Isıl kütle, rüzgâr ve gün içi sıcaklık değişimi ihmal edilmiştir. Amaç kesin mühendislik
          hesabı değil, büyüklük mertebesini ve neden-sonuç ilişkisini göstermektir.
        </Text>
        <Footer />
      </Page>
    </Document>
  );
}

export async function renderSimulationReport(data: SimulationReportData): Promise<Buffer> {
  return renderToBuffer(<SimulationReport data={data} />);
}
