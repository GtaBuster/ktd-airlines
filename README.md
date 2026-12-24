# KTD AIRLINES – Visual Studio Code Proje Paketi

Bu paket uygulamanın tüm kaynak kodlarını, optimize edilmiş görsellerini, SEO dosyalarını ve Firebase yapılandırmasını içerir.

## Visual Studio Code'da Çalıştırma

1. ZIP dosyasını bir klasöre çıkarın ve Visual Studio Code ile o klasörü açın.
2. VS Code terminalini açıp bağımlılıkları yükleyin:
   ```bash
   npm install
   ```
3. Geliştirme sunucusunu başlatın:
   ```bash
   npm run dev
   ```
4. Tarayıcıda açın:
   `http://localhost:3000`

## Yayın / Build Alma

```bash
npm run build
```
Derlenen dosyalar `dist/` klasöründe oluşur. Vercel, Netlify veya GitHub Pages gibi platformlara doğrudan bu depoyu bağlayabilirsiniz.

## İçerik Özeti
- `src/` — Tüm React + TypeScript bileşenleri, veriler, fiyatlandırma/tarih mantığı, Canlı Harita (`LiveMapModal.tsx`) ve yüksek çözünürlüklü arka plan görselleri
- `public/assets/optimized/` — WebP optimize logo, uçak, gökyüzü ve gün batımı görselleri
- `public/` — `robots.txt`, `sitemap.xml`, `site.webmanifest`, `opensearch.xml`, Google doğrulama dosyası
- `firestore.rules`, `firebase-blueprint.json`, `firebase-applet-config.json` — Veritabanı kuralları ve yapılandırması
