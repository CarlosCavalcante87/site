'use client';

import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Navbar } from './Navbar';
import { Footer } from './Footer';
import { Toast } from './Toast';
import type { SiteConfig } from '../types';

const ToastContext = createContext<(message: string) => void>(() => {});
export const useToast = () => useContext(ToastContext);

export function SiteShell({
  children,
  siteConfig,
  productsCount,
}: {
  children: React.ReactNode;
  siteConfig: SiteConfig;
  productsCount: number;
}) {
  const router = useRouter();
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    setTimeout(() => setToastMessage((prev) => (prev === message ? null : prev)), 3500);
  }, []);

  // Compatibilidade com links antigos: #admin, #produto/ID e ?p=ID
  useEffect(() => {
    const hash = window.location.hash;
    const q = new URLSearchParams(window.location.search);
    const legacyId = q.get('p') || q.get('produto');
    if (hash === '#admin') router.replace('/admin');
    else if (hash.startsWith('#produto/')) router.replace(`/produto/${encodeURIComponent(hash.replace('#produto/', ''))}`);
    else if (legacyId) router.replace(`/produto/${encodeURIComponent(legacyId)}`);
  }, [router]);

  return (
    <ToastContext.Provider value={showToast}>
      <div className="min-h-screen flex flex-col bg-[#F8F9FA] text-slate-800 antialiased">
        <Navbar
          onGoHome={() => {
            router.push('/');
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }}
          totalProductsCount={productsCount}
          initialConfig={siteConfig}
        />
        <main className="flex-1">{children}</main>
        <Footer onGoHome={() => router.push('/')} onOpenAdmin={() => router.push('/admin')} />
        <Toast message={toastMessage} onClose={() => setToastMessage(null)} />
      </div>
    </ToastContext.Provider>
  );
}
