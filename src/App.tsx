/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useMemo, lazy, Suspense } from 'react';
import { 
  Sparkles, 
  SlidersHorizontal, 
  PackageOpen, 
  X,
  ShoppingBag,
  Star
} from 'lucide-react';
import { Product, Category, SortOption, Banner, SiteConfig } from './types';
import { 
  getStoredProducts, 
  getStoredCategories, 
  trackProductClick,
  trackProductView,
  getStoredBanners,
  getStoredSiteConfig,
  setAdminPassword
} from './services/storage';
import {
  subscribeToProducts,
  subscribeToCategories,
  subscribeToBanners,
  subscribeToSiteConfig,
  subscribeToAdminPassword,
  trackCloudProductClick,
  trackCloudProductView,
  initializeFirestoreSeed
} from './services/firebaseService';
import { Navbar } from './components/Navbar';
import { Hero } from './components/Hero';
import { BannerSlider } from './components/BannerSlider';
import { CategoryNav } from './components/CategoryNav';
import { ProductCard } from './components/ProductCard';
import { ProductDetail } from './components/ProductDetail';
const AdminPanel = lazy(() => import('./components/AdminPanel').then((m) => ({ default: m.AdminPanel })));
import { Footer } from './components/Footer';
import { BottomCtaBanner } from './components/BottomCtaBanner';
import { Toast } from './components/Toast';
import { updatePageSEO } from './utils/seo';
import { trackAffiliateClick, trackPageView } from './utils/analytics';

export default function App() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [banners, setBanners] = useState<Banner[]>([]);
  const [siteConfig, setSiteConfig] = useState<SiteConfig>(() => getStoredSiteConfig());
  
  // Navigation View State: 'home' | 'detail' | 'admin'
  const [currentView, setCurrentView] = useState<'home' | 'detail' | 'admin'>('home');
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);

  // Filter & Search State
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedStore, setSelectedStore] = useState('');
  const [selectedBadge, setSelectedBadge] = useState('');
  const [onlyFeatured, setOnlyFeatured] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>('featured');

  // Toast feedback
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Load data on mount & handle URL hash sync
  const refreshData = () => {
    const loadedProducts = getStoredProducts();
    const loadedCategories = getStoredCategories();
    const loadedBanners = getStoredBanners();
    const loadedConfig = getStoredSiteConfig();
    setProducts(loadedProducts);
    setCategories(loadedCategories);
    setBanners(loadedBanners);
    setSiteConfig(loadedConfig);
  };

  useEffect(() => {
    refreshData();

    // Initialize Firestore seed if collections are new
    initializeFirestoreSeed();

    // Attach real-time cloud listeners
    const unsubProducts = subscribeToProducts((cloudProducts) => {
      if (cloudProducts && cloudProducts.length > 0) {
        setProducts(cloudProducts);
      }
    });

    const unsubCategories = subscribeToCategories((cloudCategories) => {
      if (cloudCategories && cloudCategories.length > 0) {
        setCategories(cloudCategories);
      }
    });

    const unsubBanners = subscribeToBanners((cloudBanners) => {
      if (cloudBanners && cloudBanners.length > 0) {
        setBanners(cloudBanners);
      }
    });

    const unsubSiteConfig = subscribeToSiteConfig((cloudConfig) => {
      if (cloudConfig) {
        setSiteConfig(cloudConfig);
      }
    });

    // Rotas: /produto/ID (URL real, indexável) + compatibilidade com ?p=ID e #produto/ID antigos
    const handleUrlRoute = () => {
      const hash = window.location.hash;
      const urlParams = new URLSearchParams(window.location.search);
      const queryProdId = urlParams.get('p') || urlParams.get('produto');
      const pathMatch = window.location.pathname.match(/^\/produto\/([^/]+)\/?$/);

      if (pathMatch) {
        setSelectedProductId(decodeURIComponent(pathMatch[1]));
        setCurrentView('detail');
      } else if (queryProdId) {
        setSelectedProductId(queryProdId);
        setCurrentView('detail');
        window.history.replaceState(null, '', `/produto/${encodeURIComponent(queryProdId)}`);
      } else if (hash.startsWith('#produto/')) {
        const prodId = hash.replace('#produto/', '');
        setSelectedProductId(prodId);
        setCurrentView('detail');
        window.history.replaceState(null, '', `/produto/${encodeURIComponent(prodId)}`);
      } else if (hash === '#admin') {
        setCurrentView('admin');
      } else {
        setCurrentView('home');
      }
    };

    handleUrlRoute();
    window.addEventListener('hashchange', handleUrlRoute);
    window.addEventListener('popstate', handleUrlRoute);
    return () => {
      window.removeEventListener('hashchange', handleUrlRoute);
      window.removeEventListener('popstate', handleUrlRoute);
      unsubProducts();
      unsubCategories();
      unsubBanners();
      unsubSiteConfig();
    };
  }, []);

  const showToast = (message: string) => {
    setToastMessage(message);
    setTimeout(() => {
      setToastMessage((prev) => (prev === message ? null : prev));
    }, 3500);
  };

  // Navigation handlers
  const handleOpenProduct = (product: Product) => {
    trackProductView(product.id);
    trackCloudProductView(product.id);
    setSelectedProductId(product.id);
    setCurrentView('detail');
    window.history.pushState(null, '', `/produto/${encodeURIComponent(product.id)}`);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleGoHome = () => {
    setSelectedProductId(null);
    setCurrentView('home');
    window.history.pushState(null, '', '/');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenAdmin = () => {
    if (currentView === 'admin') {
      handleGoHome();
    } else {
      setCurrentView('admin');
      window.location.hash = '#admin';
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const handleDirectStoreClick = (product: Product, e: React.MouseEvent) => {
    e.stopPropagation();
    trackProductClick(product.id);
    trackCloudProductClick(product.id);
    trackAffiliateClick(product, 'card');
    refreshData();
    window.open(product.affiliateUrl, '_blank', 'noopener,noreferrer');
    showToast(`Redirecionando para ${product.store}...`);
  };

  // Filtered & Sorted Products
  const filteredProducts = useMemo(() => {
    let result = [...products];

    // Filter by Search Query
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.store.toLowerCase().includes(q) ||
          (p.highlights && p.highlights.some((h) => h.toLowerCase().includes(q)))
      );
    }

    // Filter by Category
    if (selectedCategory) {
      result = result.filter((p) => p.category === selectedCategory);
    }

    // Filter by Store
    if (selectedStore) {
      result = result.filter((p) => p.store === selectedStore);
    }

    // Filter by Badge
    if (selectedBadge) {
      if (selectedBadge === 'Destaque' || selectedBadge === 'Destaques') {
        result = result.filter((p) => p.isFeatured || (p.badges && p.badges.includes('Destaque')));
      } else {
        result = result.filter((p) => p.badges && p.badges.includes(selectedBadge));
      }
    }

    // Filter by onlyFeatured
    if (onlyFeatured) {
      result = result.filter((p) => p.isFeatured);
    }

    // Sorting
    switch (sortBy) {
      case 'popular':
        result.sort((a, b) => (b.clicksCount || 0) - (a.clicksCount || 0));
        break;
      case 'latest':
        result.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        break;
      case 'title':
        result.sort((a, b) => a.title.localeCompare(b.title));
        break;
      case 'featured':
      default:
        // Organização Manual definida no Painel Admin (Posição #1, #2, #3, #4...)
        result.sort((a, b) => {
          const orderA = typeof a.order === 'number' && a.order > 0 ? a.order : 9999;
          const orderB = typeof b.order === 'number' && b.order > 0 ? b.order : 9999;
          if (orderA !== orderB) return orderA - orderB;
          if (a.isFeatured && !b.isFeatured) return -1;
          if (!a.isFeatured && b.isFeatured) return 1;
          return (b.clicksCount || 0) - (a.clicksCount || 0);
        });
        break;
    }

    return result;
  }, [products, searchQuery, selectedCategory, selectedStore, selectedBadge, onlyFeatured, sortBy]);

  // Achadinhos marcados no Admin como Destaque ou Coleção / Vitrine
  const featuredProducts = useMemo(() => {
    return products.filter((p) => p.isFeatured || p.isCollection);
  }, [products]);

  // Selected product object for Detail view
  const currentProduct = useMemo(() => {
    if (!selectedProductId) return null;
    return products.find((p) => p.id === selectedProductId) || null;
  }, [products, selectedProductId]);

  // Synchronize SEO & OpenGraph / WhatsApp preview with first banner and active view
  useEffect(() => {
    if (currentView === 'detail' && currentProduct) {
      updatePageSEO({
        title: `${currentProduct.title} | Achados do Dia`,
        description: currentProduct.description 
          ? currentProduct.description.slice(0, 160)
          : `Confira a oferta de ${currentProduct.title} na loja oficial ${currentProduct.store}. Link 100% verificado com desconto!`,
        image: currentProduct.images?.[0] || '/images/seo.jpg',
        url: typeof window !== 'undefined' ? `${window.location.origin}/produto/${encodeURIComponent(currentProduct.id)}` : ''
      }, currentProduct);
    } else {
      // Home / Catalog view: Use siteConfig.seo custom image or fallback to /images/seo.jpg
      const activeBanners = banners.filter((b) => b.isActive);
      const firstBanner = activeBanners[0] || banners[0];
      const seoImage = siteConfig.seo?.ogImageUrl || '/images/seo.jpg';
      const seoTitle = siteConfig.seo?.ogTitle || 'Achados do Dia – Melhores Ofertas, Cupons e Achadinhos da Internet';
      const seoDesc = siteConfig.seo?.ogDescription || 'Encontre os melhores achadinhos virais, cupons de desconto e promoções oficiais da Shopee, Mercado Livre, Amazon e Shein com links 100% verificados e seguros.';

      updatePageSEO({
        title: seoTitle,
        description: seoDesc,
        image: seoImage,
        url: typeof window !== 'undefined' ? window.location.origin : ''
      }, null);
    }
  }, [currentView, currentProduct, banners, siteConfig]);

  useEffect(() => {
    if (currentView === 'admin') return;
    trackPageView(window.location.pathname, document.title);
  }, [currentView, selectedProductId]);

  const hasActiveFilters = Boolean(searchQuery || selectedCategory || selectedStore || selectedBadge || onlyFeatured);

  const clearAllFilters = () => {
    setSearchQuery('');
    setSelectedCategory('');
    setSelectedStore('');
    setSelectedBadge('');
    setOnlyFeatured(false);
    setSortBy('featured');
  };

  // Mobile Grid Classes:
  // - Destaques & Coleções (top section): 2 cards per row on mobile
  // - Catálogo principal (below): 1 card per row on mobile
  const featuredGridClass = 'grid grid-cols-2 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3 gap-2 sm:gap-6';
  const featuredSectionPaddingClass = 'max-w-7xl mx-auto px-2 sm:px-6';
  const productsGridClass = 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3 gap-4 sm:gap-6';
  const sectionPaddingClass = 'max-w-7xl mx-auto px-3.5 sm:px-6';

  return (
    <div className="min-h-screen flex flex-col bg-[#F8F9FA] text-slate-800 antialiased">
      {/* Global Navbar */}
      <Navbar
        onGoHome={handleGoHome}
        onOpenAdmin={handleOpenAdmin}
        isAdminActive={currentView === 'admin'}
        totalProductsCount={products.length}
      />

      <main className="flex-1">
        <h1 className="sr-only">
          Achados do Dia – Melhores Ofertas, Cupons e Achadinhos da Internet
        </h1>

        {/* VIEW 1: HOME PAGE (Catalog + Prominent Categories) */}
        {currentView === 'home' && (
          <div>
            {/* 3 Banners Section right at the top (where the text 'Ofertas do Dia para Facilitar a Sua Vida' was) */}
            <BannerSlider
              banners={banners}
              onSelectCategory={(catName) => {
                setSelectedCategory(catName);
                const catalogEl = document.getElementById('catalogo-achados');
                if (catalogEl) {
                  catalogEl.scrollIntoView({ behavior: 'smooth' });
                }
              }}
            />

            {/* Store filters */}
            <Hero
              selectedStore={selectedStore}
              onSelectStore={setSelectedStore}
              selectedBadge={selectedBadge}
              onSelectBadge={setSelectedBadge}
              products={products}
            />

            {/* Search Bar & Buscar Button */}
            <CategoryNav
              searchQuery={searchQuery}
              onSearchChange={setSearchQuery}
            />

            {/* SEÇÃO EXCLUSIVA: ÁREA DE DESTAQUE PRIORITÁRIO & COLEÇÕES */}
            {featuredProducts.length > 0 && !searchQuery && !selectedCategory && !selectedStore && !selectedBadge && !onlyFeatured && (
              <section className={`${featuredSectionPaddingClass} pt-4 sm:pt-6 pb-2`}>
                <div className="relative overflow-hidden bg-gradient-to-br from-amber-500/15 via-orange-500/10 to-amber-50/60 rounded-2.5xl sm:rounded-3xl border-2 border-amber-400 p-3 sm:p-7 shadow-xl shadow-amber-500/15 ring-2 ring-amber-300/40">
                  {/* Decorative ambient radial glows */}
                  <div className="absolute -top-24 -right-24 w-80 h-80 bg-gradient-to-br from-amber-400/35 to-orange-500/25 rounded-full blur-3xl pointer-events-none -z-10" />
                  <div className="absolute -bottom-24 -left-24 w-80 h-80 bg-gradient-to-tr from-orange-400/25 to-amber-300/20 rounded-full blur-3xl pointer-events-none -z-10" />

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6 relative z-10">
                    <div className="flex items-center gap-3">
                      <div className="relative">
                        <div className="absolute -inset-1 bg-gradient-to-r from-amber-400 via-orange-500 to-amber-500 rounded-2xl blur-xs opacity-75 animate-pulse" />
                        <div className="relative w-12 h-12 rounded-2xl bg-gradient-to-tr from-amber-500 to-orange-600 text-white flex items-center justify-center shadow-lg shadow-orange-500/40">
                          <Sparkles className="w-6 h-6 fill-current text-amber-100" />
                        </div>
                      </div>
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <h2 className="text-lg sm:text-2xl font-black text-slate-900 tracking-tight flex items-center gap-1.5">
                            Achadinhos em Destaque
                          </h2>
                          <span className="inline-flex px-3 py-1 rounded-full bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 text-white text-[11px] sm:text-xs font-black uppercase tracking-wider shadow-md shadow-orange-500/35 ring-2 ring-amber-300/60">
                            ★ Top Destaques
                          </span>
                        </div>
                        <p className="text-xs sm:text-sm text-slate-700 font-medium mt-0.5">
                          Seleção premium com as melhores ofertas e produtos virais com maior aprovação
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-xs font-black text-amber-950 bg-gradient-to-r from-amber-200 via-amber-100 to-orange-100 px-3.5 py-2 rounded-xl flex items-center gap-2 border border-amber-300 shadow-sm">
                        <Star className="w-4 h-4 fill-amber-500 text-amber-600" />
                        <span>{featuredProducts.length} {featuredProducts.length === 1 ? 'achado VIP' : 'achados VIP em alta'}</span>
                      </span>
                    </div>
                  </div>

                  <div className={`${featuredGridClass} relative z-10`}>
                    {featuredProducts.map((product) => (
                      <ProductCard
                        key={`featured-area-${product.id}`}
                        product={product}
                        onOpenProduct={handleOpenProduct}
                        onDirectStoreClick={handleDirectStoreClick}
                        isTopFeaturedArea={true}
                      />
                    ))}
                  </div>
                </div>
              </section>
            )}

            {/* Main Products Grid Section */}
            <section id="catalogo-achados" className={`${sectionPaddingClass} py-6 sm:py-8`}>
              {/* Controls bar: Results Count & Active Filter Pills */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 pb-4 border-b border-slate-200">
                <div className="flex items-center gap-2 flex-wrap">
                  <div className="flex items-center gap-2">
                    <ShoppingBag className="w-5 h-5 text-orange-600" />
                    <h2 className="text-lg sm:text-xl font-bold text-slate-900">
                      {onlyFeatured 
                        ? 'Ofertas em Destaque' 
                        : (selectedCategory || 'Todas as Ofertas do Dia')}
                    </h2>
                  </div>
                  <span className="text-xs font-semibold text-slate-500 tabular-nums">
                    ({filteredProducts.length} {filteredProducts.length === 1 ? 'oferta' : 'ofertas encontradas'})
                  </span>

                  {hasActiveFilters && (
                    <button
                      onClick={clearAllFilters}
                      className="ml-2 inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-200 hover:bg-slate-300 text-slate-700 text-xs font-medium cursor-pointer"
                    >
                      <X className="w-3 h-3" />
                      Limpar filtros
                    </button>
                  )}
                </div>

                {featuredProducts.length > 0 && (
                  <button
                    onClick={() => setOnlyFeatured(!onlyFeatured)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold transition-all cursor-pointer w-fit ${
                      onlyFeatured
                        ? 'bg-amber-500 text-white shadow-sm shadow-amber-500/30'
                        : 'bg-amber-50 text-amber-800 border border-amber-300 hover:bg-amber-100'
                    }`}
                  >
                    <Star className={`w-3.5 h-3.5 ${onlyFeatured ? 'fill-white text-white' : 'fill-amber-500 text-amber-500'}`} />
                    <span>{onlyFeatured ? 'Mostrando Apenas Destaques' : 'Ver Apenas Destaques'}</span>
                  </button>
                )}
              </div>

              {/* Product Cards Grid */}
              {filteredProducts.length === 0 ? (
                <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center max-w-lg mx-auto my-8">
                  <PackageOpen className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                  <h3 className="text-base font-bold text-slate-800 mb-1">
                    Nenhum achadinho encontrado
                  </h3>
                  <p className="text-xs text-slate-500 mb-4">
                    Não encontramos nenhum produto com os filtros selecionados. Tente remover palavras-chave ou categorias.
                  </p>
                  <button
                    onClick={clearAllFilters}
                    className="px-4 py-2 rounded-xl bg-orange-600 hover:bg-orange-700 text-white font-semibold text-xs transition-colors cursor-pointer"
                  >
                    Ver Todos os Produtos
                  </button>
                </div>
              ) : (
                <div className={productsGridClass}>
                  {filteredProducts.map((product) => (
                    <ProductCard
                      key={product.id}
                      product={product}
                      onOpenProduct={handleOpenProduct}
                      onDirectStoreClick={handleDirectStoreClick}
                    />
                  ))}
                </div>
              )}
            </section>

            {/* Bottom CTA Banner (Abaixo do último card, acima do rodapé) */}
            {siteConfig.bottomCtaBanner?.isActive !== false && (
              <BottomCtaBanner
                config={siteConfig.bottomCtaBanner}
                whatsappNumber={siteConfig.whatsappNumber}
              />
            )}
          </div>
        )}

        {/* VIEW 2: PRODUCT DETAIL PAGE */}
        {currentView === 'detail' && currentProduct && (
          <ProductDetail
            product={currentProduct}
            allProducts={products}
            onBack={handleGoHome}
            onSelectRelated={handleOpenProduct}
            onShowToast={showToast}
          />
        )}

        {/* VIEW 3: ADMIN PANEL */}
        {currentView === 'admin' && (
          <Suspense fallback={<div className="p-10 text-center text-sm text-slate-500">Carregando painel...</div>}>
          <AdminPanel
            products={products}
            categories={categories}
            onRefreshData={refreshData}
            onCloseAdmin={handleGoHome}
            onShowToast={showToast}
            onViewProduct={handleOpenProduct}
          />
          </Suspense>
        )}
      </main>

      {/* Global Footer */}
      <Footer
        onGoHome={handleGoHome}
        onOpenAdmin={handleOpenAdmin}
        onSelectCategory={(catName) => {
          setSelectedCategory(catName);
          handleGoHome();
        }}
      />

      {/* Global Notification Toast */}
      <Toast message={toastMessage} onClose={() => setToastMessage(null)} />
    </div>
  );
}
