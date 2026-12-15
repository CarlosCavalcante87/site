import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { ProductPageClient } from '@/components/ProductPageClient';
import { getProduct, getProducts } from '@/lib/server-data';
import { SITE_URL, SITE_NAME, DEFAULT_OG_IMAGE } from '@/lib/site';

export const revalidate = 300;
export const dynamicParams = true; // produtos novos são gerados sob demanda e depois cacheados

type Props = { params: Promise<{ id: string }> };

export async function generateStaticParams() {
  const products = await getProducts();
  return products.map((p) => ({ id: p.id }));
}

const abs = (u?: string) => (!u ? `${SITE_URL}${DEFAULT_OG_IMAGE}` : u.startsWith('http') ? u : `${SITE_URL}${u.startsWith('/') ? '' : '/'}${u}`);

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { id } = await params;
  const product = await getProduct(decodeURIComponent(id));
  if (!product) return { title: 'Produto não encontrado', robots: { index: false, follow: false } };

  const description = (product.description || `Confira a oferta de ${product.title} na ${product.store}. Link verificado.`)
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 160);
  const image = abs(product.images?.[0]);
  const url = `/produto/${encodeURIComponent(product.id)}`;

  return {
    title: product.title,
    description,
    alternates: { canonical: url },
    openGraph: { type: 'website', siteName: SITE_NAME, locale: 'pt_BR', url, title: product.title, description, images: [{ url: image, alt: product.title }] },
    twitter: { card: 'summary_large_image', title: product.title, description, images: [image] },
  };
}

export default async function ProductPage({ params }: Props) {
  const { id } = await params;
  const product = await getProduct(decodeURIComponent(id));
  if (!product) notFound();

  const allProducts = await getProducts();
  const url = `${SITE_URL}/produto/${encodeURIComponent(product.id)}`;
  const price = product.price != null && !isNaN(Number(product.price)) && Number(product.price) > 0 ? Number(product.price) : null;
  const rating = Number(product.rating);
  const reviews = Number(product.reviewCount);

  const jsonLd = [
    {
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: product.title,
      description: product.description || `Oferta de ${product.title} na ${product.store}.`,
      image: (product.images?.length ? product.images : [DEFAULT_OG_IMAGE]).map(abs),
      brand: { '@type': 'Brand', name: product.store || SITE_NAME },
      url,
      ...(price
        ? {
            offers: {
              '@type': 'Offer',
              url,
              priceCurrency: 'BRL',
              price,
              itemCondition: 'https://schema.org/NewCondition',
              availability: 'https://schema.org/InStock',
              seller: { '@type': 'Organization', name: product.store },
            },
          }
        : {}),
      // Só envia nota quando existe de verdade (evita dados estruturados inventados)
      ...(rating > 0 && reviews > 0
        ? { aggregateRating: { '@type': 'AggregateRating', ratingValue: rating, reviewCount: reviews, bestRating: 5, worstRating: 1 } }
        : {}),
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Início', item: `${SITE_URL}/` },
        { '@type': 'ListItem', position: 2, name: product.title, item: url },
      ],
    },
  ];

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      <ProductPageClient product={product} allProducts={allProducts} />
    </>
  );
}
