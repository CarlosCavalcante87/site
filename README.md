# Achados do Dia (Next.js)

Loja de afiliados em Next.js (App Router) com pré-renderização dos produtos.

- `/` e `/produto/[id]` são geradas no servidor (ISR, revalidação a cada 5 min), com `<title>`, canonical, Open Graph e JSON-LD (Product, BreadcrumbList) já no HTML.
- Produto inexistente retorna 404 real. `sitemap.xml` e `robots.txt` são dinâmicos.
- Links de afiliado usam `rel="sponsored nofollow noopener noreferrer"`.
- `/admin` é carregado só no navegador (noindex). Links antigos (`#admin`, `#produto/ID`, `?p=ID`) redirecionam.

## Rodar
```
npm install
cp .env.example .env.local   # ajuste NEXT_PUBLIC_SITE_URL e o GA4
npm run dev                  # http://localhost:3000
npm run build && npm start
```

## Deploy (Vercel)
Importe o projeto; o Next.js é detectado automaticamente. Defina `NEXT_PUBLIC_SITE_URL` e, opcionalmente, `NEXT_PUBLIC_GA_MEASUREMENT_ID`.
Publique também `firestore.rules` e `storage.rules` no Firebase Console.

## Dados
O servidor lê produtos, categorias, banners e `settings/siteConfig` do Firestore por REST (leitura pública).
Se o Firestore estiver inacessível, usa `src/data/initialData.ts`.
Alterações no painel aparecem nas páginas em até 5 minutos.
