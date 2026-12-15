import 'server-only';
import { cache } from 'react';
import firebaseConfig from '../../firebase-applet-config.json';
import { INITIAL_PRODUCTS, INITIAL_CATEGORIES, INITIAL_BANNERS, INITIAL_SITE_CONFIG } from '@/data/initialData';
import type { Product, Category, Banner, SiteConfig } from '@/types';
import { REVALIDATE_SECONDS } from './site';

/**
 * Leitura pública do Firestore via REST (sem SDK, sem conexões abertas no build).
 * Em qualquer falha usa os dados iniciais, para o build e o site nunca quebrarem.
 */
const BASE = `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/${
  firebaseConfig.firestoreDatabaseId || '(default)'
}/documents`;

/* eslint-disable @typescript-eslint/no-explicit-any */
function decode(v: any): any {
  if (v == null) return null;
  if ('stringValue' in v) return v.stringValue;
  if ('integerValue' in v) return Number(v.integerValue);
  if ('doubleValue' in v) return v.doubleValue;
  if ('booleanValue' in v) return v.booleanValue;
  if ('nullValue' in v) return null;
  if ('timestampValue' in v) return v.timestampValue;
  if ('arrayValue' in v) return (v.arrayValue.values || []).map(decode);
  if ('mapValue' in v) return decodeFields(v.mapValue.fields || {});
  return null;
}
function decodeFields(fields: Record<string, any>) {
  const out: Record<string, any> = {};
  for (const [k, val] of Object.entries(fields)) out[k] = decode(val);
  return out;
}

async function fetchJson(url: string): Promise<any | null> {
  try {
    const res = await fetch(url, {
      next: { revalidate: REVALIDATE_SECONDS, tags: ['catalog'] },
      signal: AbortSignal.timeout(8000),
    });
    if (!res.ok) return null;
    return await res.json();
  } catch {
    return null;
  }
}

async function listCollection<T>(name: string): Promise<T[] | null> {
  const items: T[] = [];
  let pageToken = '';
  do {
    const json = await fetchJson(`${BASE}/${name}?pageSize=300${pageToken ? `&pageToken=${encodeURIComponent(pageToken)}` : ''}`);
    if (!json) return items.length ? items : null;
    for (const d of json.documents || []) {
      const data = decodeFields(d.fields || {});
      if (!data.id) data.id = String(d.name).split('/').pop();
      items.push(data as T);
    }
    pageToken = json.nextPageToken || '';
  } while (pageToken);
  return items;
}

export const getProducts = cache(async (): Promise<Product[]> => {
  const list = await listCollection<Product>('products');
  return list && list.length > 0 ? list : INITIAL_PRODUCTS;
});

export const getProduct = cache(async (id: string): Promise<Product | null> => {
  const all = await getProducts();
  return all.find((p) => p.id === id) || null;
});

export const getCategories = cache(async (): Promise<Category[]> => {
  const list = await listCollection<Category>('categories');
  return list && list.length > 0 ? list : INITIAL_CATEGORIES;
});

export const getBanners = cache(async (): Promise<Banner[]> => {
  const list = await listCollection<Banner>('banners');
  return list && list.length > 0 ? list : INITIAL_BANNERS;
});

export const getSiteConfig = cache(async (): Promise<SiteConfig> => {
  const json = await fetchJson(`${BASE}/settings/siteConfig`);
  if (json?.fields) return { ...INITIAL_SITE_CONFIG, ...(decodeFields(json.fields) as Partial<SiteConfig>) };
  return INITIAL_SITE_CONFIG;
});
