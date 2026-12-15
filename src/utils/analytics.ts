/** Eventos GA4. O script é carregado em app/layout.tsx quando NEXT_PUBLIC_GA_MEASUREMENT_ID está definido. */
declare global {
  interface Window {
    gtag?: (...args: unknown[]) => void;
  }
}

export function trackAffiliateClick(
  product: { id: string; title: string; store: string; category?: string; price?: number },
  source: 'card' | 'detail'
): void {
  if (typeof window === 'undefined') return;
  window.gtag?.('event', 'affiliate_click', {
    product_id: product.id,
    product_name: product.title,
    store: product.store,
    category: product.category,
    value: typeof product.price === 'number' ? product.price : undefined,
    currency: 'BRL',
    source,
  });
}
