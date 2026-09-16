import * as react from 'react';
import { ReactNode } from 'react';
import { T as TmsClient } from './client-C3qJhi0e.js';
import { F as FormatParams, a as ManifestLocale } from './types-CJZQnKgg.js';

declare function TmsProvider({ client, children, 
/** false yapılırsa açılışta otomatik senkronizasyon yapılmaz. */
autoSync, }: {
    client: TmsClient;
    children: ReactNode;
    autoSync?: boolean;
}): react.FunctionComponentElement<react.ProviderProps<TmsClient | null>>;
declare function useTmsClient(): TmsClient;
/** Çeviri fonksiyonu + aktif dil bilgisi. OTA güncellemesinde otomatik tazelenir. */
declare function useTranslationOTA(): {
    t: (key: string, params?: FormatParams, fallback?: string) => string;
    locale: string;
    version: number;
    supportedLocales: ManifestLocale[];
    setLocale: (locale: string) => Promise<unknown>;
    sync: () => Promise<unknown>;
};

export { TmsProvider, useTmsClient, useTranslationOTA };
