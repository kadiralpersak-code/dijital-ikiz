# EkoSınıf İkiz — Antigravity Proje Kuralları

1. Tüm kullanıcı arayüzü metinleri, butonlar, etiketler, placeholder'lar ve hata mesajları %100 Türkçe ve imla kurallarına uygun olmalıdır.
2. Hiçbir dosya içine API anahtarı, veritabanı şifresi veya gizli token yazma. Tüm gizli değerleri `process.env` üzerinden oku.
3. Her veritabanı ve kota kontrolü mutlaka sunucu tarafında (Server Actions veya Route Handlers) yapılmalıdır; sadece istemci kontrolü ile yetinme.
4. Tüm sayfalar hem 375px mobil ekranda hem 1280px masaüstü ekranda taşma olmadan çalışmalıdır.
5. Her iterasyon tamamlandığında `npm run build` ile hata olmadığını doğrula.
