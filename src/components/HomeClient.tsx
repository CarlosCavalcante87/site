'use client';

import React, { useState, useEffect, useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { Sparkles, PackageOpen, X, ShoppingBag, Star, Layers } from 'lucide-react';
import type { Product, Category, SortOption, Banner, SiteConfig } from '../types';
import { trackProductClick, trackProductView } from '../services/storage';
import {
  subscribeToProducts,
  subscribeToCategories,
  subscribeToBanners,
  subscribeToSiteConfig,
  trackCloudProductClick,
  trackCloudProductView,
} from '../services/firebaseService';
import { BannerSlider } from './BannerSlider';
import { Hero } from './Hero';
import { CategoryNav } from './CategoryNav';
import { ProductCard } from './ProductCard';
import { BottomCtaBanner } from './BottomCtaBanner';
import { useToast } from './SiteShell';
import { trackAffiliateClick } from '../utils/analytics';

interface HomeClientProps {
  initialProducts: Product[];
  initialCategories: Category[];
  initialBanners: Banner[];
  initialSiteConfig: SiteConfig;
}

export function HomeClient({ initialProducts, initialBanners, initialSiteConfig }: HomeClientProps) {
  const router = useRouter();
  const showToast = useToast();
  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [banners, setBanners] = useState<Banner[]>(initialBanners);
  const [siteConfig, setSiteConfig] = useState<SiteConfig>(initialSiteConfig);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('');
  const [selectedStore, setSelectedStore] = useState('');
  const [selectedBadge, setSelectedBadge] = useState('');
  const [onlyFeatured, setOnlyFeatured] = useState(false);
  const [sortBy, setSortBy] = useState<SortOption>('featured');

  // Atualizações em tempo real depois da hidratação (o HTML inicial já vem pronto do servidor)
  useEffect(() => {
    const u1 = subscribeToProducts((list) => { if (list && list.length > 0) setProducts(list); });
    const u2 = subscribeToBanners((list) => { if (list && list.length > 0) setBanners(list); });
    const u3 = subscribeToSiteConfig((cfg) => { if (cfg) setSiteConfig(cfg); });
    const u4 = subscribeToCategories(() => {});
    return () => { u1(); u2(); u3(); u4(); };
  }, []);

  const handleOpenProduct = (product: Product) => {
    trackProductView(product.id);
    trackCloudProductView(product.id);
    router.push(`/produto/${encodeURIComponent(product.id)}`);
  };

  const handleDirectStoreClick = (product: Product, e: React.MouseEvent) => {
    e.stopPropagation();
    trackProductClick(product.id);
    trackCloudProductClick(product.id);
    trackAffiliateClick(product, 'card');
    // Se o clique veio de um <a>, o navegador abre o link; senão (clique no card) abrimos aqui.
    if (!(e.currentTarget instanceof HTMLAnchorElement)) {
      window.open(product.affiliateUrl, '_blank', 'noopener,noreferrer');
    }
    showToast(`Redirecionando para ${product.store}...`);
  };

  // Filtered & Sorted Products — o catálogo principal só tem produtos;
  // as coleções/vitrines ficam na seção própria e não se repetem aqui.
  const filteredProducts = useMemo(() => {
    let result = [...products].filter((p) => !p.isCollection);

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

  // Destaque: só produtos marcados como Destaque (sem coleções)
  const featuredProducts = useMemo(() => {
    return products.filter((p) => p.isFeatured && !p.isCollection);
  }, [products]);

  // Coleções / Vitrines: só os itens marcados como Coleção
  const collectionProducts = useMemo(() => {
    return products.filter((p) => p.isCollection);
  }, [products]);

  // Coleções que combinam com a busca / filtros ativos
  const filteredCollections = useMemo(() => {
    let result = [...collectionProducts];
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase().trim();
      result = result.filter(
        (p) =>
          p.title.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          p.store.toLowerCase().includes(q)
      );
    }
    if (selectedCategory) {
      result = result.filter((p) => p.category === selectedCategory);
    }
    if (selectedStore) {
      result = result.filter((p) => p.store === selectedStore);
    }
    return result;
  }, [collectionProducts, searchQuery, selectedCategory, selectedStore]);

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
  // No PC, no máximo 4 itens por linha, mesmo com a tela larga;
  // os cards ficam mais largos em vez de caber um 5º por linha.
  const featuredGridClass = 'grid grid-cols-2 md:grid-cols-2 lg:grid-cols-4 xl:grid-cols-4 gap-2 sm:gap-6';
  const featuredSectionPaddingClass = 'max-w-[1920px] mx-auto px-2 sm:px-6 lg:px-8';
  const productsGridClass = 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 xl:grid-cols-4 gap-4 sm:gap-6';
  const sectionPaddingClass = 'max-w-[1920px] mx-auto px-3.5 sm:px-6 lg:px-8';

  return (
    <div>
      <h1 className="sr-only">Achados do Dia – Melhores Ofertas, Cupons e Achadinhos da Internet</h1>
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

            {/* SEÇÃO EXCLUSIVA: COLEÇÕES / VITRINES (listas, não produtos avulsos) */}
            {filteredCollections.length > 0 && !onlyFeatured && !selectedBadge && (
              <section className={`${featuredSectionPaddingClass} pt-4 sm:pt-6 pb-2`}>
                <div className="relative overflow-hidden bg-gradient-to-br from-indigo-500/15 via-purple-500/10 to-indigo-50/60 rounded-2.5xl sm:rounded-3xl border-2 border-indigo-400 p-3 sm:p-7 shadow-xl shadow-indigo-500/15 ring-2 ring-indigo-300/40">
                  {/* Decorative ambient radial glows */}
                  <div className="absolute -top-24 -right-24 w-80 h-80 bg-gradient-to-br from-indigo-400/35 to-purple-500/25 rounded-full blur-3xl pointer-events-none -z-10" />
                  <div className="absolute -bottom-24 -left-24 w-80 h-80 bg-gradient-to-tr from-purple-400/25 to-indigo-300/20 rounded-full blur-3xl pointer-events-none -z-10" />

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-6 relative z-10">
                    <div className="flex items-center gap-3">
                      <div className="relative">
                        <div className="absolute -inset-1 bg-gradient-to-r from-indigo-400 via-purple-500 to-indigo-500 rounded-2xl blur-xs opacity-75 animate-pulse" />
                        <div className="relative w-12 h-12 rounded-2xl bg-gradient-to-tr from-indigo-500 to-purple-600 text-white flex items-center justify-center shadow-lg shadow-indigo-500/40">
                          <Layers className="w-6 h-6 text-indigo-100" />
                        </div>
                      </div>
                      <div>
                        <div className="flex items-center gap-2 flex-wrap">
                          <h2 className="text-lg sm:text-2xl font-black text-slate-900 tracking-tight flex items-center gap-1.5">
                            Coleções e Vitrines
                          </h2>
                          <span className="inline-flex px-3 py-1 rounded-full bg-gradient-to-r from-indigo-500 via-purple-500 to-indigo-600 text-white text-[11px] sm:text-xs font-black uppercase tracking-wider shadow-md shadow-indigo-500/35 ring-2 ring-indigo-300/60">
                            Listas prontas
                          </span>
                        </div>
                        <p className="text-xs sm:text-sm text-slate-700 font-medium mt-0.5">
                          Listas por tema — abra uma vitrine e veja todas as ofertas dela
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <span className="text-xs font-black text-indigo-950 bg-gradient-to-r from-indigo-200 via-indigo-100 to-purple-100 px-3.5 py-2 rounded-xl flex items-center gap-2 border border-indigo-300 shadow-sm">
                        <Layers className="w-4 h-4 text-indigo-600" />
                        <span>{filteredCollections.length} {filteredCollections.length === 1 ? 'vitrine' : 'vitrines'}</span>
                      </span>
                    </div>
                  </div>

                  <div className={`${featuredGridClass} relative z-10`}>
                    {filteredCollections.map((product) => (
                      <ProductCard
                        key={`collection-area-${product.id}`}
                        product={product}
                        onOpenProduct={handleOpenProduct}
                        onDirectStoreClick={handleDirectStoreClick}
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
  );
}
