/**
 * Google Analytics 4 (opcional). Defina VITE_GA_MEASUREMENT_ID (ex.: G-XXXXXXXXXX) no .env / Vercel.
 * Sem o ID, todas as funções são no-op.
 */
type GtagFn = (...args: unknown[]) => void;

const GA_ID = (import.meta.env?.VITE_GA_MEASUREMENT_ID as string | undefined)?.trim();

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: GtagFn;
  }
}

export function initAnalytics(): void {
  if (!GA_ID || typeof document === 'undefined' || window.gtag) return;
  const s = document.createElement('script');
  s.async = true;
  s.src = `https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(GA_ID)}`;
  document.head.appendChild(s);
  window.dataLayer = window.dataLayer || [];
  window.gtag = function (...args: unknown[]) {
    window.dataLayer!.push(args);
  };
  window.gtag('js', new Date());
  window.gtag('config', GA_ID, { send_page_view: false });
}

export function trackPageView(path: string, title?: string): void {
  window.gtag?.('event', 'page_view', { page_path: path, page_title: title || document.title });
}

export function trackAffiliateClick(product: { id: string; title: string; store: string; category?: string; price?: number }, source: 'card' | 'detail'): void {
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
