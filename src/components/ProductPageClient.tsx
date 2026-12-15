'use client';

import React, { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import type { Product } from '../types';
import { ProductDetail } from './ProductDetail';
import { useToast } from './SiteShell';
import { trackProductView } from '../services/storage';
import { trackCloudProductView } from '../services/firebaseService';

export function ProductPageClient({ product, allProducts }: { product: Product; allProducts: Product[] }) {
  const router = useRouter();
  const showToast = useToast();

  useEffect(() => {
    trackProductView(product.id);
    trackCloudProductView(product.id);
  }, [product.id]);

  return (
    <ProductDetail
      product={product}
      allProducts={allProducts}
      onBack={() => router.push('/')}
      onSelectRelated={(p) => router.push(`/produto/${encodeURIComponent(p.id)}`)}
      onShowToast={showToast}
    />
  );
}
