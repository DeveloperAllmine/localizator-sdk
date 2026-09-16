# localizator-sdk

**Over-The-Air (OTA) çeviri SDK'sı** — React Native ve Next.js için offline-first istemci.
Uygulama mağaza güncellemesi beklemeden yeni çevirileri alır.

Bu depo [`DeveloperAllmine/localizator`](https://github.com/DeveloperAllmine/localizator) monorepo'sundan
üretilir. Derlenmiş `dist/` klasörü depoya commit edilir; `github:` ile kurulduğunda
ek bir derleme adımı çalışmaz.

## Kurulum

npm'e yayınlanmaz; doğrudan GitHub'dan kurulur:

```json
{
  "dependencies": {
    "localizator-sdk": "github:DeveloperAllmine/localizator-sdk"
  }
}
```

```bash
npm install github:DeveloperAllmine/localizator-sdk

# belirli bir sürüme sabitlemek için (önerilir):
npm install github:DeveloperAllmine/localizator-sdk#v1.0.0
```

React Native için ayrıca:

```bash
npm install react-native-mmkv
cd ios && pod install
```

## Alt yollar

| Giriş | Ortam | İçerik |
| :-- | :-- | :-- |
| `localizator-sdk` | her yerde | `TmsClient`, biçimlendirici, depo adaptörleri |
| `localizator-sdk/react` | React | `TmsProvider`, `useTranslationOTA` |
| `localizator-sdk/react-native` | React Native | `createNativeTmsClient` (MMKV) + React kancaları |
| `localizator-sdk/web` | tarayıcı | `createWebTmsClient` + React kancaları |
| `localizator-sdk/server` | Next.js RSC | `getTranslations`, `fetchManifest` |

Sunucu ve istemci kodu bilerek ayrı girişlerde: `"use client"` yönergesi dosya başında
bulunmak zorundadır ve kök giriş her ikisini birden ihraç etseydi istemci kodu sunucu
bileşenlerine sızardı.

## React Native

```ts
// src/i18n/tms.ts
import { MMKV } from 'react-native-mmkv';
import { createNativeTmsClient } from 'localizator-sdk/react-native';
import tr from '../assets/locales/tr.json';
import en from '../assets/locales/en.json';

export const tms = createNativeTmsClient({
  mmkv: new MMKV({ id: 'tms-translations' }),
  publicKey: 'UYGULAMA_PUBLIC_KEY',
  manifestUrl: 'https://api.tms.domain.com/api/v1/ota/manifest',
  environment: 'production',
  bundledTranslations: { tr, en },
  onLog: (message, meta) => __DEV__ && console.log(message, meta),
});
```

`bundledTranslations`, internetsiz ilk açılışta (day-0) arayüzün boş kalmaması içindir.
En güncel JSON'ları sürüm almadan önce panelden dışa aktarıp depoya gömün.

```tsx
// App.tsx
import { TmsProvider } from 'localizator-sdk/react-native';
import { tms } from './src/i18n/tms';

export default function App() {
  return (
    <TmsProvider client={tms}>
      <RootNavigator />
    </TmsProvider>
  );
}
```

```tsx
import { useTranslationOTA } from 'localizator-sdk/react-native';

const { t, locale, setLocale, supportedLocales } = useTranslationOTA();

t('auth.login.title');                       // "Giriş Yap"
t('auth.greeting', { userName: 'Deniz' });   // değişken
t('dashboard.orders', { count: 3 });         // çoğul
t('olmayan.anahtar', {}, 'Yedek metin');     // fallback
```

Uygulama öne gelince tazelemek için:

```ts
import { AppState } from 'react-native';
import { tms } from './src/i18n/tms';

AppState.addEventListener('change', (state) => {
  if (state === 'active') void tms.sync();
});
```

## Next.js (App Router)

```tsx
// app/[locale]/layout.tsx — sunucu
import { getTranslations } from 'localizator-sdk/server';

export default async function Layout({ params, children }) {
  const { locale } = await params;

  const { t, dictionary } = await getTranslations({
    publicKey: process.env.TMS_PUBLIC_KEY!,
    manifestUrl: process.env.TMS_MANIFEST_URL!,
    locale,
    manifestRevalidate: 60,   // manifest kısa ömürlü
    bundleRevalidate: 3600,   // bundle immutable, uzun tutulabilir
  });

  return (
    <html lang={locale}>
      <body>
        <h1>{t('auth.login.title')}</h1>
        <TranslationsBridge locale={locale} dictionary={dictionary}>
          {children}
        </TranslationsBridge>
      </body>
    </html>
  );
}
```

```tsx
// app/[locale]/translations-bridge.tsx — istemci
'use client';

import { useMemo } from 'react';
import { createWebTmsClient, TmsProvider } from 'localizator-sdk/web';

export function TranslationsBridge({ locale, dictionary, children }) {
  const client = useMemo(
    () =>
      createWebTmsClient({
        publicKey: process.env.NEXT_PUBLIC_TMS_PUBLIC_KEY!,
        manifestUrl: process.env.NEXT_PUBLIC_TMS_MANIFEST_URL!,
        initialLocale: locale,
        initialDictionary: dictionary,
      }),
    [locale, dictionary],
  );

  return <TmsProvider client={client}>{children}</TmsProvider>;
}
```

## Nasıl çalışır

1. Uygulama açılırken yerel içerik yüklenir (MMKV / localStorage cache → gömülü JSON).
   **Ağ beklenmez**, ekran anında gelir.
2. Arka planda manifest sorgulanır. Yanıt; sürümü, checksum'ı ve doğrudan CDN adresini
   birlikte döner — ikinci bir "yolu ver" isteği yoktur.
3. Yerel sürüm güncelse **CDN'e hiç gidilmez**. Değilse bundle doğrudan CDN'den indirilir,
   kaydedilir ve arayüz yeniden yüklenmeden tazelenir.

Ağ hataları yutulur; uygulama gömülü/cache'li içerikle çalışmaya devam eder. Bozuk cache
otomatik temizlenir. `t()` hiçbir koşulda hata fırlatmaz — anahtar yoksa verilen fallback,
o da yoksa anahtarın kendisi döner.

## Güncelleme

Bu depo elle düzenlenmez; monorepo'dan üretilir:

```bash
bun run sync:sdk-repo    # kaynakları kopyalar, derler, tip kontrolü yapar
```

Ardından bu depoda commit + push edin, tüketen projelerde `npm update localizator-sdk`
çalıştırın.

## Lisans

MIT
