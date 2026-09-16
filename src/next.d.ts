/**
 * Next.js'in `fetch` üzerine eklediği cache seçenekleri.
 *
 * SDK, `next` paketine bağımlılık kurmamak için tipi burada genişletir; böylece
 * paket saf bir tarayıcı/edge ortamında da derlenebilir.
 */
declare global {
  interface RequestInit {
    next?: {
      revalidate?: number | false;
      tags?: string[];
    };
  }
}

export {};
