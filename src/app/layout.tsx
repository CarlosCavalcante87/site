import type { Metadata, Viewport } from 'next';
import Script from 'next/script';
import './globals.css';
import { SiteShell } from '@/components/SiteShell';
import { getProducts, getSiteConfig } from '@/lib/server-data';
import { SITE_URL, SITE_NAME, SITE_DESCRIPTION, DEFAULT_OG_IMAGE } from '@/lib/site';

export const revalidate = 300;

const TITLE = 'Melhores Ofertas e Achadinhos da Internet';

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: TITLE, template: `%s | ${SITE_NAME}` },
  description: SITE_DESCRIPTION,
  keywords: ['achados do dia', 'achadinhos', 'promoções', 'cupons de desconto', 'shopee', 'mercado livre', 'amazon', 'shein', 'ofertas relâmpago'],
  authors: [{ name: SITE_NAME }],
  alternates: { canonical: '/' },
  robots: { index: true, follow: true, googleBot: { index: true, follow: true, 'max-image-preview': 'large', 'max-snippet': -1 } },
  icons: { icon: '/favicon.svg', apple: DEFAULT_OG_IMAGE },
  openGraph: {
    type: 'website',
    siteName: SITE_NAME,
    locale: 'pt_BR',
    url: '/',
    title: TITLE,
    description: SITE_DESCRIPTION,
    images: [{ url: DEFAULT_OG_IMAGE, width: 1200, height: 630, alt: TITLE }],
  },
  twitter: { card: 'summary_large_image', title: TITLE, description: SITE_DESCRIPTION, images: [DEFAULT_OG_IMAGE] },
};

export const viewport: Viewport = { themeColor: '#EA580C', width: 'device-width', initialScale: 1 };

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [products, siteConfig] = await Promise.all([getProducts(), getSiteConfig()]);
  const gaId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.trim();

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'WebSite',
        '@id': `${SITE_URL}/#website`,
        url: `${SITE_URL}/`,
        name: SITE_NAME,
        description: SITE_DESCRIPTION,
        inLanguage: 'pt-BR',
        publisher: { '@id': `${SITE_URL}/#organization` },
      },
      {
        '@type': 'Organization',
        '@id': `${SITE_URL}/#organization`,
        name: SITE_NAME,
        url: `${SITE_URL}/`,
        logo: `${SITE_URL}${DEFAULT_OG_IMAGE}`,
      },
    ],
  };

  return (
    <html lang="pt-BR">
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&family=Outfit:wght@500;600;700;800&display=swap"
          rel="stylesheet"
        />
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
      </head>
      <body className="bg-[#F8F9FA] text-[#1E293B] antialiased min-h-screen">
        <SiteShell siteConfig={siteConfig} productsCount={products.length}>
          {children}
        </SiteShell>
        {gaId && (
          <>
            <Script src={`https://www.googletagmanager.com/gtag/js?id=${encodeURIComponent(gaId)}`} strategy="afterInteractive" />
            <Script id="ga-init" strategy="afterInteractive">
              {`window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}window.gtag=gtag;gtag('js',new Date());gtag('config','${gaId.replace(/[^A-Za-z0-9-]/g, '')}');`}
            </Script>
          </>
        )}
      </body>
    </html>
  );
}
