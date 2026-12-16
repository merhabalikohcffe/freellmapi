# FreeLLMAPI — Cloudflare Workers Containers (deneysel)

Bu klasör, FreeLLMAPI’yi Cloudflare Workers Containers üzerinden çalıştırmak için bir Worker/Durable Object yönlendiricisi sağlar. Uygulamanın mevcut Docker imajını kullanır; ana uygulama kodunu Cloudflare Workers runtime’ına taşımaya çalışmaz.

## Önemli gereksinimler ve veri uyarısı

- Cloudflare Containers, Workers **Paid** planı gerektirir.
- Bu kurulum tek bir Durable Object/container örneğine yönlendirir; uygulama anahtarları ve ayarları SQLite veritabanında tutulur.
- Container diski varsayılan olarak kalıcı değildir. Worker son container dosya sistemi snapshot’ını Durable Object’te saklayıp yeni başlangıçta geri yükler; çalışırken her 5 dakikada bir snapshot almaya çalışır.
- Snapshot’lar beta özelliğidir ve veritabanı için işlem seviyesinde atomiklik/garantili yedek değildir. Beklenmeyen kapanma anında son snapshot’tan sonraki değişiklikler kaybolabilir; snapshot başarısızlığı veya platform limitleri de veriyi etkileyebilir. Bu nedenle bu uyarlama **deneme/küçük kişisel kullanım** içindir; kritik veya üretim verisi için güvenilir kalıcı SQLite depolaması sayılmamalıdır.
- Cloudflare’a gerçek deploy ve hesap üzerinde doğrulama yapılmadı. Deploy için Cloudflare hesabı, Workers Paid planı ve `wrangler login` gerekir.

Kalıcı veri kaybı kabul edilemiyorsa bu dağıtım yolunu kullanma. SQLite’ı uygun bir kalıcı volume sunan Docker hostunda çalıştırmak veya uygulamayı desteklenen harici veritabanına taşımak gerekir; mevcut proje D1/Postgres’i tak-çalıştır biçiminde desteklemiyor.

## Yerelde kontrol

Repo kökünde:

```bash
npm ci
npx wrangler@latest types
npx wrangler@latest deploy --dry-run
```

Container’lı yerel geliştirme için Docker Desktop/daemon ve güncel Wrangler gerekir:

```bash
npx wrangler@latest dev
```

`dev` komutu Cloudflare hesabına yayın yapmaz; container emülasyonu yerel Docker gerektirir.

## Cloudflare’a dağıtım

1. Workers Paid planını etkinleştir ve yerel Wrangler oturumunu aç:

   ```bash
   npx wrangler@latest login
   ```

2. Şifreleme anahtarını **sır olarak** üretip Cloudflare’a ekle. Anahtarı Git’e koyma veya sohbetten paylaşma:

   ```bash
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   npx wrangler@latest secret put ENCRYPTION_KEY
   ```

3. Dağıt:

   ```bash
   npx wrangler@latest deploy
   ```

4. İlk kurulumda dashboard hesabını oluştur. Uzak erişim için gereken tek seferlik kurulum kodunu Cloudflare Worker/Container loglarından kontrol et. Üretim URL’sini açmadan önce Cloudflare Access veya eşdeğer erişim koruması ekle; bu API proxy’sini korumasız biçimde herkese açık bırakma.

## Kod yapısı

- `../wrangler.jsonc`: Durable Object ve Container tanımı; tek örnek hedeflenir.
- `worker.js`: gelen HTTP isteklerini aynı container’a iletir, internete çıkışı açık tutar (LLM sağlayıcılarına istek gerekir) ve container snapshot’ını periyodik olarak günceller.
