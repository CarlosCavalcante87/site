'use client';

import dynamic from 'next/dynamic';

const AdminClient = dynamic(() => import('./AdminClient'), {
  ssr: false,
  loading: () => <div className="p-10 text-center text-sm text-slate-500">Carregando painel...</div>,
});

export function AdminLoader() {
  return <AdminClient />;
}
