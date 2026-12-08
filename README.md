# KKTC 2026 Milletvekilliği Seçimi — Sandık Bazında Raporlar

Statik bir web sitesidir: sunucu tarafında PHP, veritabanı ya da derleme adımı gerekmez.

## Dosyalar

| Dosya | Açıklama |
|---|---|
| `index.html` | Sayfa iskeleti ve sekmeler |
| `assets/style.css` | Görünüm |
| `assets/app.js` | Hesaplamalar, tablolar, grafikler |
| `data/data.json` | 998 sandık × 407 aday verisi (~1 MB; gzip ile ~220 KB) |
| `assets/favicon.svg` | Site simgesi |
| `.htaccess` | Apache için sıkıştırma ve önbellek ayarları (isteğe bağlı) |

## Yayınlama

Klasörün içeriğini web sunucusunun kök dizinine (veya bir alt dizine) kopyalamak yeterlidir. Tüm yollar görelidir.

**Nginx** (örnek):

```nginx
server {
    listen 80;
    server_name secim.ornek.com;
    root /var/www/kktc-secim-2026-web;
    index index.html;
    charset utf-8;
    gzip on;
    gzip_types application/json text/css application/javascript image/svg+xml;
    location / { try_files $uri $uri/ /index.html; }
}
```

**Apache**: klasörü `DocumentRoot` altına kopyalayın; `.htaccess` sıkıştırmayı açar (`mod_deflate` gerekir).

**Ücretsiz statik barındırma**: GitHub Pages, Cloudflare Pages ya da Netlify'a klasörü olduğu gibi yükleyebilirsiniz.

## Not

`index.html` dosyasını çift tıklayarak (`file://`) açarsanız tarayıcı `data/data.json` dosyasını yüklemeyi engeller. Yerelde denemek için:

```bash
cd kktc-secim-2026-web
python3 -m http.server 8000
# http://localhost:8000
```

İnternetsiz, tek dosyalık sürüm için `KKTC 2026 MV Sandik Raporu.html` dosyasını kullanın.

## Kaynak ve sorumluluk

Veriler Yüksek Mahkeme Bilgi İşlem Merkezi'nin 7 Aralık 2026 tarihli PDF çıktılarından derlenmiş ve resmi tablolarla karşılaştırılarak kontrol edilmiştir. Site resmi değildir; kesin sonuçlar için Yüksek Seçim Kurulu'nun açıklamaları esas alınmalıdır.
