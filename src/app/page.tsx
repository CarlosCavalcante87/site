import { HomeClient } from '@/components/HomeClient';
import { getProducts, getCategories, getBanners, getSiteConfig } from '@/lib/server-data';
import { SITE_URL } from '@/lib/site';

export const revalidate = 300;

export default async function HomePage() {
  const [products, categories, banners, siteConfig] = await Promise.all([
    getProducts(),
    getCategories(),
    getBanners(),
    getSiteConfig(),
  ]);

  const itemList = {
    '@context': 'https://schema.org',
    '@type': 'ItemList',
    itemListElement: products.slice(0, 30).map((p, i) => ({
      '@type': 'ListItem',
      position: i + 1,
      url: `${SITE_URL}/produto/${encodeURIComponent(p.id)}`,
      name: p.title,
    })),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(itemList) }} />
      <HomeClient
        initialProducts={products}
        initialCategories={categories}
        initialBanners={banners}
        initialSiteConfig={siteConfig}
      />
    </>
  );
}
