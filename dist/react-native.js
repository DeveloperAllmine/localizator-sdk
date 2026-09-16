"use client";
import {
  TmsClient,
  createMemoryStorage,
  createMmkvStorage,
  createTmsClient,
  createWebStorage,
  formatMessage,
  resolveKey
} from "./chunk-P4MCZYCH.js";
import {
  TmsProvider,
  useTmsClient,
  useTranslationOTA
} from "./chunk-YLUBPHJ6.js";

// src/react-native.ts
function createNativeTmsClient(options) {
  const { mmkv, ...rest } = options;
  return new TmsClient({
    ...rest,
    storage: mmkv ? createMmkvStorage(mmkv) : createMemoryStorage()
  });
}
export {
  TmsClient,
  TmsProvider,
  createMemoryStorage,
  createMmkvStorage,
  createNativeTmsClient,
  createTmsClient,
  createWebStorage,
  formatMessage,
  resolveKey,
  useTmsClient,
  useTranslationOTA
};
//# sourceMappingURL=react-native.js.map