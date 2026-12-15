import Link from 'next/link';

export default function NotFound() {
  return (
    <div className="max-w-lg mx-auto text-center py-24 px-4">
      <h1 className="text-2xl font-bold text-slate-900 mb-2">Oferta não encontrada</h1>
      <p className="text-sm text-slate-600 mb-6">Este achadinho pode ter saído do ar. Veja as ofertas de hoje.</p>
      <Link href="/" className="inline-block px-5 py-2.5 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-semibold text-sm">
        Ver todas as ofertas
      </Link>
    </div>
  );
}
