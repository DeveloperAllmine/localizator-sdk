"use client";
"use client";
import {
  TmsClient,
  createWebStorage
} from "./chunk-P4MCZYCH.js";
import {
  TmsProvider,
  useTmsClient,
  useTranslationOTA
} from "./chunk-YLUBPHJ6.js";

// src/web.ts
function createWebTmsClient(options) {
  const { initialDictionary, initialLocale, ...rest } = options;
  return new TmsClient({
    ...rest,
    initialLocale,
    storage: createWebStorage(),
    bundledTranslations: initialDictionary && initialLocale ? { [initialLocale]: initialDictionary } : void 0
  });
}
export {
  TmsProvider,
  createWebTmsClient,
  useTmsClient,
  useTranslationOTA
};
//# sourceMappingURL=web.js.map