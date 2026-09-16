import { defineConfig } from 'tsup';

/**
 * Tip üretimi TEK GEÇİŞTE yapılır. Her yapılandırma kendi .d.ts parçalarını
 * üretirse `TmsClient` sınıfı iki ayrı yerde tanımlanır ve TypeScript bunları
 * farklı tipler sayar; tüketici kökten aldığı tipi `/react`ten gelen değere
 * atayınca TS2322 alır. `dts.entry` ile tüm girişlerin tipleri birlikte üretilir.
 *
 * İkinci yapılandırmanın tek işi `"use client"` yönergesini korumak: esbuild
 * yönergeyi düşürdüğü için banner kullanılır, `treeshake` de kapalı olmalı
 * (açıkken çıktı Rollup'tan geçiyor ve banner kayboluyor).
 */
const external = ['react', 'react-native', 'react-native-mmkv'];

export default defineConfig([
  {
    entry: { index: 'src/index.ts', server: 'src/server.ts' },
    format: ['esm', 'cjs'],
    dts: {
      entry: {
        index: 'src/index.ts',
        server: 'src/server.ts',
        react: 'src/react.tsx',
        'react-native': 'src/react-native.ts',
        web: 'src/web.ts',
      },
    },
    sourcemap: true,
    treeshake: true,
    target: 'es2021',
    external,
  },
  {
    entry: {
      react: 'src/react.tsx',
      'react-native': 'src/react-native.ts',
      web: 'src/web.ts',
    },
    format: ['esm', 'cjs'],
    dts: false,
    sourcemap: true,
    treeshake: false,
    target: 'es2021',
    external,
    banner: { js: '"use client";' },
  },
]);
