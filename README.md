# EkoSınıf İkiz — Okul Enerji ve Isı Kaybı Dijital İkiz Platformu

**Canlı adres:** https://dijital-ikiz-nu.vercel.app

EkoSınıf İkiz, öğretmen ve öğrencilerin kendi sınıflarının **dijital ikizini** oluşturduğu, %100 Türkçe ve mobil uyumlu bir web uygulamasıdır. Sınıfın pencereleri, duvar yalıtımı, ısınma sistemi, lambaları, cihazları ve öğrenci sayısı girilir. Uygulama ısı kayıplarını, aylık enerji tüketimini, karbon ayak izini ve TL maliyetini fizik formülleriyle hesaplar, sonucu okulun **gerçek faturasıyla** karşılaştırır ve "Ne olurdu?" senaryolarıyla tasarruf potansiyelini gösterir.

## Kimin için?

- **Fen Bilimleri, Fizik, Coğrafya ve STEM öğretmenleri:** Isı, enerji ve sürdürülebilirlik konularını soyut örnekler yerine öğrencinin oturduğu sınıfın verisiyle işlemek için.
- **Öğrenciler (ortaokul ve lise):** Kendi sınıflarını ölçüp modelleyerek proje tabanlı öğrenme yapmak için.
- **Okul yöneticileri ve eko-okul kulüpleri:** Hangi iyileştirmenin (fitil, LED, ısıcam, mantolama) okula kaç yılda geri döneceğini görmek için.

## Eğitsel hedef

**Hedeflenen problem:** Öğrenciler ısı iletimi, enerji dönüşümü ve verim konularını formül olarak ezberler, ancak bunları gündelik hayatla ilişkilendiremez. Okulların enerji faturası da öğrenciye görünmez bir sayıdır.

**Öğrenme çıktıları.** Uygulamayı kullanan öğrenci:

1. Isının sıcaktan soğuğa aktığını ve kaybın sıcaklık farkıyla doğru orantılı olduğunu (Q = U·A·ΔT) kendi sınıfının verisiyle açıklar.
2. Malzemenin yalıtım özelliğini (U değeri) karşılaştırır: tek cam, çift cam ve ısıcam arasındaki farkı sayısal olarak yorumlar.
3. Enerjinin korunumunu ısı dengesi üzerinden kavrar: kaçan ısı öğrenciler, güneş, cihazlar ve ısıtıcı tarafından karşılanır.
4. Güç (W) ile enerji (kWh) arasındaki farkı ve verimin anlamını açıklar.
5. Teorik model ile gerçek ölçüm (fatura) arasındaki sapmayı yorumlar ve olası nedenler hakkında hipotez kurar.
6. Enerji tasarrufu önlemlerini kWh, CO₂ ve TL geri ödeme süresi açısından karşılaştırarak veriye dayalı karar verir.

Her simülasyonun altındaki **"Nasıl Hesapladık?"** paneli, bu adımların her birini formül, öğrencinin kendi sayıları ve "Neden önemli?" açıklamasıyla gösterir.

## Nasıl kullanılır?

1. **Kayıt olun** (e-posta + en az 8 karakterli şifre) ve giriş yapın.
2. **Panelde** "Örnek Sınıf Ekle" ile hazır *10-A Fen Sınıfı* ikizini oluşturun ya da **"Yeni Sınıf Ekle"** ile kendi sınıfınızı girin:
   - boyutlar, pencere sayısı/alanı, cam türü,
   - il ve ilçe (isteğe bağlı; seçilince iklim bölgesi otomatik önerilir), kat konumu, pencerelerin baktığı yön, duvar yalıtımı,
   - ısınma sistemi, günlük ısıtma süresi, öğrenci sayısı, lambalar ve dijital cihazlar,
   - faturadaki aylık elektrik (kWh) ve doğalgaz (m³) / kömür (kg) tüketimi.
3. **Sınıf sayfasında** aylık faturaları girin. Grafik, her ay gerçek tüketim ile modelin tahminini yan yana gösterir.
4. **Simülasyon ekranında** dış sıcaklığı girin ya da sınıfa il eklediyseniz **"Şu anki sıcaklık"** / **"Ay ortalaması"** ile hava durumundan otomatik alın, istediğiniz iyileştirmeleri işaretleyip **"Simülasyonu Çalıştır"**a basın.
5. Sonuçlarda sapma tanısını, ısı kaybı dağılımını, ısı dengesini, eğitim yılı tahminini, maliyet/geri ödeme analizini ve adım adım formülleri inceleyin.
6. **"PDF Rapor İndir"** ile simülasyonun 3 sayfalık A4 raporunu indirin (geçmişteki her kayıt için de **PDF** butonu vardır). Geçmişi **CSV** olarak da indirebilirsiniz.

## Özellikler

- **Kimlik doğrulama:** `bcryptjs` ile şifre hash'leme, `jose` JWT ile HTTP-Only oturum çerezi, `src/middleware.ts` ile korumalı sayfalar (`/panel`, `/siniflar`, `/simulasyon`). Giriş yapmayan kullanıcı giriş sayfasına yönlendirilir.
- **Dijital ikiz sınıf modeli:** Geometri, cam türü, yalıtım, kat konumu, cephe yönü, iklim bölgesi, ısınma sistemi, aydınlatma, cihazlar ve öğrenci sayısı.
- **Fizik motoru (`src/lib/energyEngine.ts`):** Pencere, duvar, çatı ve döşeme iletim kayıpları; doğrama sızıntısı ve öğrenci taze hava ihtiyacı; öğrenci, cihaz ve güneş kazançları; sistem ve dağıtım verimi; cihazların bekleme tüketimi; TS 825 iklim bölgesine göre Eylül–Haziran aylık sezon tahmini.
- **Sapma analizi:** Gerçek fatura ile model karşılaştırılır. Isıtma ve elektrik sapması ayrı raporlanır, Türkçe tanı mesajı üretilir.
- **"Ne Olurdu?" senaryoları:** Isıcam, LED, mantolama, pencere fitili, ısı pompası, hareket sensörü, bekleme modunu kapatma ve 0–4 °C termostat düşürme.
- **Maliyet ve geri ödeme:** Düzenlenebilir birim fiyatlarla aylık ve yıllık TL maliyet, yatırım kalemleri ve geri ödeme süresi.
- **Fatura geçmişi:** Aylık faturalar ile modelin aynı ay tahmini grafikte karşılaştırılır. Sınıfın konumu girilmişse model, o ay **ölçülen** ortalama dış sıcaklıkla hesaplanır.
- **Hava durumu entegrasyonu:** 81 il ve ilçe konumuna göre anlık sıcaklık ve geçmiş ay ortalaması [Open-Meteo](https://open-meteo.com) üzerinden alınır (anahtarsız, CC BY 4.0). Çağrılar yalnızca sunucudan yapılır, dışarıya sadece koordinat gönderilir. Servis yanıt vermezse elle giriş ve bölge ortalaması kullanılmaya devam eder; sorgular simülasyon hakkı harcamaz.
- **PDF rapor:** Sunucuda `@react-pdf/renderer` ile üretilen A4 rapor: sınıf bilgileri (simülasyon anındaki hâliyle), sonuç özeti, fatura sapma tanısı, ısı kayıp/kazanç çubukları, senaryo karşılaştırma tablosu, yatırım ve geri ödeme, eğitim yılı aylık tablo ve adım adım formüller. Türkçe karakterler için Inter yazı tipi gömülür (SIL OFL 1.1, `src/assets/fonts/OFL.txt`). Rapor indirmek simülasyon hakkı harcamaz.
- **Referans değerler (`/referans`):** Elektrik/doğalgaz/kömür fiyatları, emisyon katsayıları, yatırım maliyetleri ve ortalama cihaz güçleri tek bir tabloda; her değerin kaynağı, bağlantısı, "doğrulandı/yaklaşık" durumu ve güncelleme tarihi görünür. 90 günü geçen değerler "güncellenmeli" olarak işaretlenir. Değerleri yalnızca `ADMIN_EMAILS` ortam değişkenindeki yöneticiler günceller; diğer kullanıcılar okur. Resmî kaynaklar (EPDK, EPİAŞ) anahtarsız ve makine okunur veri sunmadığı için otomatik çekme yerine kaynağı belgelenmiş yönetici güncellemesi tercih edildi.
- **3D dijital ikiz:** Sınıf sayfasında, sınıfın kendi ölçülerinden üretilen döndürülebilir 3D model (`three` + `@react-three/fiber`): pencere boşluklu dış cephe, sıralar ve öğrenciler, lambalar. Isı haritası modunda yüzeyler m² başına ısı kaybına göre renklenir, doğrama sızıntısı mavi parçacıklarla akar; değerler iklim bölgesinin ocak ortalamasında hesaplanır. Ana sayfada örnek sınıfın ikizi döner. WebGL yoksa SVG cephe şeması çizilir; "hareketi azalt" tercihinde animasyon durur. Harici yazı tipi/HDR indirilmez.
- **Grafikler (Recharts):** Isı kaybı dağılımı, ısı dengesi, senaryo karşılaştırma, gerçek–teorik kıyas, eğitim yılı aylık tüketim.

## Kullanım kotası

- Her kullanıcının **kayan 24 saatlik pencerede 5 simülasyon** hakkı vardır (`usage_logs` tablosu).
- Kalan hak panelde ve simülasyon ekranında ilerleme çubuğuyla gösterilir. Limit dolunca buton kilitlenir ve Türkçe uyarı ile yenilenme bilgisi verilir. Sunucu `429 Too Many Requests` döner.
- Kota kontrolü **sunucuda**, kullanıcıya özel bir PostgreSQL kilidiyle (advisory lock) aynı transaction içinde yapılır. Aynı anda gönderilen isteklerle limit aşılamaz.
- Simülasyon kaydı silinse de kota iade edilmez. Geçmiş kayıtları incelemek ve fatura girmek hak harcamaz.

## Güvenlik

- Kodda ve depoda gizli anahtar yoktur. `DATABASE_URL` ve `AUTH_SECRET` yalnızca `.env.local` (yerel) ve Vercel ortam değişkenlerinde tutulur. Tüm veritabanı işlemleri sunucu tarafındaki Route Handler'larda yapılır.
- Çıkış yapıldığında oturum sunucuda iptal edilir (`tokenVersion`). Kopyalanmış eski çerezler de geçersiz olur.
- Kaba kuvvet koruması: 15 dakikada e-posta başına 5, IP başına 20 hatalı giriş denemesinden sonra geçici kilit. Aynı IP'den saatte en fazla 5 kayıt.
- CSRF için Origin kontrolü, açık yönlendirme koruması, CSP/HSTS ve diğer güvenlik başlıkları.

## Model varsayımları

| Parametre | Değer |
|---|---|
| Ders günü / ay | 22 gün |
| Günlük ders süresi | 7 saat |
| Öğrenci duyulur ısısı | 70 W |
| Öğrenci başına taze hava | 18 m³/h (≈5 l/s) |
| Cam U değeri (tek / çift / ısıcam) | 5,2 / 2,8 / 1,4 W/m²K |
| Duvar U değeri (yalıtımsız / standart / mantolu) | 1,4 / 0,6 / 0,35 W/m²K |
| Doğalgaz / kömür enerji karşılığı | 10,64 kWh/m³ / 5,0 kWh/kg |
| Emisyon (doğalgaz / kömür / elektrik) | 0,20 / 0,34 / 0,44 kg CO₂/kWh |
| İklim bölgeleri | TS 825'in 4 derece-gün bölgesi; aylık ortalama sıcaklıklar temsilî ilin yaklaşık uzun yıllar değerleridir |

Model, sınıf ölçeğinde sadeleştirilmiş bir kararlı hâl hesabıdır. Isıl kütle, rüzgâr ve gün içi sıcaklık değişimi ihmal edilmiştir. Amaç kesin mühendislik hesabı değil, büyüklük mertebesini ve neden-sonuç ilişkisini öğretmektir.

## Teknoloji yığını

- **Framework:** Next.js 15 (App Router, TypeScript)
- **Stil ve görselleştirme:** Tailwind CSS v4 (marka token'ları `src/app/globals.css` içinde), Lucide ikonları, Recharts
- **Veritabanı:** Neon Postgres + Prisma ORM
- **Kimlik doğrulama ve doğrulama:** `bcryptjs`, `jose`, `zod`
- **Test ve kalite:** Vitest, ESLint, GitHub Actions (CI)

## Kurulum ve yerel çalıştırma

```bash
npm install
cp .env.example .env.local   # DATABASE_URL ve en az 32 karakterlik AUTH_SECRET girin
npm run db:push              # tabloları oluşturur (Prisma .env.local'i okumaz; aşağıya bakın)
npm run dev                  # http://localhost:3000
```

> Prisma CLI yalnızca `.env` dosyasını okur. `db:push` için değişkenleri kabuğa yükleyin: `set -a && source .env.local && set +a && npm run db:push`

## Test ve derleme

```bash
npm test            # fizik motoru, kota, doğrulama, güvenlik ve API testleri
npm run lint        # ESLint
npx tsc --noEmit    # TypeScript tip kontrolü
npm run build       # production derlemesi
```

Her push'ta GitHub Actions bu adımları otomatik çalıştırır (`.github/workflows/ci.yml`).

## Vercel'de yayınlama

1. Depoyu GitHub'a push edin ve Vercel'de **Add New Project** ile bağlayın.
2. **Environment Variables** bölümüne `DATABASE_URL` (Neon), `AUTH_SECRET` (en az 32 karakter) ve referans değerleri düzenleyecek yöneticilerin e-postalarını `ADMIN_EMAILS` (virgülle ayrılmış) olarak ekleyin.
3. **Deploy**. Derleme komutu `prisma generate && next build` çalıştırır.
4. Şema değiştiyse deploy öncesinde `npm run db:push` ile Neon tablolarını güncelleyin.

## İterasyon geçmişi

| # | İterasyon | Öne çıkanlar |
|---|---|---|
| 1 | Proje iskeleti ve kimlik doğrulama | Prisma şeması, kayıt/giriş, JWT oturum, korumalı rotalar |
| 2 | Dijital ikiz ve fizik motoru | Sınıf yönetimi, ısı kaybı hesabı, örnek sınıf |
| 3 | Kota ve simülasyon ekranı | 24 saatlik kota, What-If senaryoları, Recharts grafikleri |
| 4 | Görsel cila ve dokümantasyon | Türkçe hata ekranları, README |
| 5 | Sağlamlaştırma | Eşzamanlı kota açığı kapatıldı, ESLint ve CI |
| 6 | Model kalibrasyonu | Öğrenci, güneş, çatı/döşeme, iklim bölgesi; örnek sınıf sapması %150'den ~%11'e indi |
| 7 | Fatura geçmişi ve maliyet | Aylık fatura kıyası, TL maliyet, geri ödeme, 5 yeni senaryo |
| 8 | Eğitsel derinlik | "Nasıl Hesapladık?" paneli, ısı dengesi grafiği, CSV/PDF |
| 9 | Güvenlik | Oturum iptali, kaba kuvvet koruması, CSRF, güvenlik başlıkları |
| 10 | Kalite | Marka token'ları, Türkçe sayı biçimi, bileşen ayrıştırma, API testleri |
| 11 | Hava durumu | İl/ilçe konumu, anlık ve aylık ortalama sıcaklık, faturalarda ölçülmüş sıcaklık |
| 12 | PDF rapor | Simülasyon sonucunun 3 sayfalık indirilebilir A4 raporu |
| 13 | Referans değerler | Kaynaklı ve tarihli fiyat, emisyon, yatırım ve cihaz değerleri; işaretli tasarruf farkları |
| 14 | 3D ve tasarım | Sınıfın 3D ısı haritası; ana sayfa yeniden tasarımı (gerçek sayılar ve ürün arayüzü) |
