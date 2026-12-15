'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import type { Product, Category } from '../types';
import { getStoredProducts, getStoredCategories } from '../services/storage';
import { subscribeToProducts, subscribeToCategories } from '../services/firebaseService';
import { AdminPanel } from './AdminPanel';
import { useToast } from './SiteShell';

export default function AdminClient() {
  const router = useRouter();
  const showToast = useToast();
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);

  const refreshData = () => {
    setProducts(getStoredProducts());
    setCategories(getStoredCategories());
  };

  useEffect(() => {
    refreshData();
    const u1 = subscribeToProducts((list) => { if (list && list.length > 0) setProducts(list); });
    const u2 = subscribeToCategories((list) => { if (list && list.length > 0) setCategories(list); });
    return () => { u1(); u2(); };
  }, []);

  return (
    <AdminPanel
      products={products}
      categories={categories}
      onRefreshData={refreshData}
      onCloseAdmin={() => router.push('/')}
      onShowToast={showToast}
      onViewProduct={(p) => router.push(`/produto/${encodeURIComponent(p.id)}`)}
    />
  );
}
