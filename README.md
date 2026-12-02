# EkoSınıf İkiz — Okul Enerji ve Isı Kaybı Dijital İkiz Platformu

**EkoSınıf İkiz**, öğretmen ve öğrencilerin kendi sınıflarının fiziksel özelliklerini modelleyerek ısı kayıplarını, elektrik tüketimini, karbon ayak izini (`kg CO₂`) ve gerçek fatura/sayaç tüketimi ile teorik model arasındaki sapmaları analiz edebilecekleri **%100 Türkçe**, mobil öncelikli bir dijital ikiz platformudur.

## Temel Özellikler

- **Güvenli Kimlik Doğrulama:** E-posta + şifre (`bcryptjs` hash), `jose` JWT ile HTTP-Only oturum çerezi ve `src/middleware.ts` üzerinden korumalı rota yönetimi (`/panel`, `/siniflar`, `/simulasyon`).
- **Dijital İkiz Sınıf Yönetimi:** Sınıf alanı, tavan yüksekliği, pencere sayısı/alanı, cam türü (Tek Cam, Çift Cam, Isıcam), ısınma stili (Doğalgaz Kazan, Kömür, Isı Pompası/Klima, Elektrikli Isıtıcı), aydınlatma (Floresan/LED), dinamik dijital cihaz listesi ve gerçek aylık fatura tüketimi.
- **Tek Tıkla Örnek Sınıf:** Yeni kullanıcılar panelden tek tıkla **"10-A Fen Sınıfı"** dijital ikizini oluşturarak platformu hemen deneyebilir.
- **Deterministik Fiziksel Hesaplama Motoru (`src/lib/energyEngine.ts`):**
  - Pencere ve dış duvar iletim ısı kaybı (`W`)
  - Havalandırma / sızıntı ısı kaybı (`W`)
  - Lamba ve dijital cihazlardan iç ısı kazancı (`W`)
  - Aylık net ısıtma ve elektrik tüketimi (`kWh/ay`)
  - Aylık ve eğitim yılı (9 ay) karbon ayak izi (`kg CO₂`)
  - Gerçek fatura vs. teorik model sapma yüzdesi ve otomatik Türkçe tanı mesajı
- **"Ne Olurdu?" (What-If) Senaryoları:** Tek tıkla camları Isıcam'a, lambaları LED'e çevirme veya hedef sıcaklığı `2 °C` düşürme; Recharts ile yan yana karşılaştırma ve ısı kaybı dağılım grafikleri.
- **Adil Kullanım Kotası (`usage_logs`):** Her kullanıcı için son 24 saatte maksimum **5 simülasyon** hakkı. Limit dolduğunda sunucu `429 Too Many Requests` döner. Geçmiş simülasyonlar silinse dahi `usage_logs` korunduğu için kota iadesi yapılmaz.

## Teknoloji Yığını

- **Framework:** Next.js 15 (App Router, TypeScript)
- **Stil & Görselleştirme:** Tailwind CSS v4, Lucide Icons, Recharts
- **Veritabanı & ORM:** Neon Postgres + Prisma ORM
- **Kimlik Doğrulama & Doğrulama:** `bcryptjs`, `jose`, `zod`
- **Test:** Vitest

## Kurulum ve Yerel Çalıştırma

### 1. Bağımlılıkları Yükleyin
```bash
npm install
```

### 2. Ortam Değişkenlerini Ayarlayın
`.env.example` dosyasını `.env.local` olarak kopyalayın ve Neon Postgres bağlantı adresiniz ile güçlü bir `AUTH_SECRET` girin:

```bash
cp .env.example .env.local
```

```env
DATABASE_URL="postgresql://KULLANICI:SIFRE@EP-ORNEK.eu-central-1.aws.neon.tech/neondb?sslmode=require"
AUTH_SECRET="en-az-32-karakter-uzunlugunda-rastgele-gizli-anahtar"
```

> **Güvenlik Notu:** `.env.local` dosyası `.gitignore` içindedir; hiçbir gizli anahtar koda veya Git deposuna eklenmez.

### 3. Veritabanı Tablolarını Oluşturun
```bash
npm run db:push
```

### 4. Geliştirme Sunucusunu Başlatın
```bash
npm run dev
```
Uygulama `http://localhost:3000` adresinde çalışacaktır.

## Test ve Derleme Komutları

```bash
# Birim testlerini çalıştır (fizik motoru ve 24 saatlik kota)
npm test

# TypeScript tip kontrolü
npx tsc --noEmit

# Production derlemesi
npm run build
```

## Vercel Üzerinde Yayınlama

1. Projeyi GitHub deponuza push edin.
2. Vercel panelinde **Add New Project** ile deponuzu bağlayın.
3. **Environment Variables** bölümüne `DATABASE_URL` (Neon Postgres URI) ve `AUTH_SECRET` değerlerini ekleyin.
4. **Deploy** butonuna tıklayın. `npm run build` komutu otomatik olarak `prisma generate && next build` çalıştırır.
