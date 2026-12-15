import type { Metadata } from 'next';
import { AdminLoader } from '@/components/AdminLoader';

export const metadata: Metadata = { title: 'Painel administrativo', robots: { index: false, follow: false } };

export default function AdminPage() {
  return <AdminLoader />;
}
