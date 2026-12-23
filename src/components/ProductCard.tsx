'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import { ExternalLink, Star, ArrowRight, Eye, Check, Layers } from 'lucide-react';
import { Product } from '../types';
import { STORE_CONFIG } from '../services/storage';
import { StoreLogo, StoreImagePlaceholder } from './StoreLogo';

interface ProductCardProps {
  product: Product;
  onOpenProduct: (product: Product) => void;
  onDirectStoreClick: (product: Product, e: React.MouseEvent) => void;
  isTopFeaturedArea?: boolean;
}

export const ProductCard: React.FC<ProductCardProps> = ({
  product,
  onOpenProduct,
  onDirectStoreClick,
  isTopFeaturedArea = false,
}) => {
  const storeConfig = STORE_CONFIG[product.store] || STORE_CONFIG.Outro;
  // Sem foto genérica de reserva: sem foto (ou com foto quebrada) o card mostra
  // a logo da loja (StoreImagePlaceholder), nunca uma foto aleatória.
  const mainImage = product.images?.[0]?.trim() || null;
  const secondaryImage = (product.images && product.images.length > 1 && product.images[1]?.trim() && product.images[1].trim() !== mainImage)
    ? product.images[1].trim()
    : null;

  const secondaryBadge = product.badges?.find((b) => b && b !== 'Destaque') || null;
  const parsedPrice = product.price != null && product.price !== ('' as any) && !isNaN(Number(product.price)) ? Number(product.price) : null;
  const parsedOriginalPrice = product.originalPrice != null && product.originalPrice !== ('' as any) && !isNaN(Number(product.originalPrice)) ? Number(product.originalPrice) : null;
  const parsedRating = product.rating != null && !isNaN(Number(product.rating)) && Number(product.rating) > 0 ? Number(product.rating) : null;
  const parsedReviewCount = product.reviewCount != null && !isNaN(Number(product.reviewCount)) && Number(product.reviewCount) > 0 ? Number(product.reviewCount) : null;

  const [mainImageLoaded, setMainImageLoaded] = useState(false);
  const [mainImageFailed, setMainImageFailed] = useState(false);
  const [secondaryImageLoaded, setSecondaryImageLoaded] = useState(false);
  const mainImgRef = useRef<HTMLImageElement | null>(null);
  const secondaryImgRef = useRef<HTMLImageElement | null>(null);

  useEffect(() => {
    setMainImageLoaded(false);
    setMainImageFailed(false);
    if (mainImgRef.current?.complete && mainImgRef.current.naturalWidth > 0) {
      setMainImageLoaded(true);
    }
  }, [mainImage]);

  useEffect(() => {
    setSecondaryImageLoaded(false);
    if (secondaryImgRef.current?.complete && secondaryImgRef.current.naturalWidth > 0) {
      setSecondaryImageLoaded(true);
    }
  }, [secondaryImage]);

  const handleCardClick = (e: React.MouseEvent) => {
    if (product.isCollection) {
      onDirectStoreClick(product, e);
    } else {
      onOpenProduct(product);
    }
  };

  return (
    <div className={isTopFeaturedArea ? "relative group/card h-full flex flex-col" : "h-full flex flex-col"}>
      {isTopFeaturedArea && (
        <div
          className="absolute -inset-0.5 sm:-inset-1 bg-gradient-to-r from-amber-400 via-orange-500 to-amber-500 rounded-2.5xl opacity-40 group-hover/card:opacity-100 blur-xs sm:blur-sm group-hover/card:blur-md transition-all duration-300 -z-10 pointer-events-none"
          aria-hidden="true"
        />
      )}
      <article
        onClick={handleCardClick}
        className={`group bg-white rounded-2xl overflow-hidden flex flex-col flex-1 transition-all duration-300 cursor-pointer text-left ${
          isTopFeaturedArea
            ? 'relative border-2 border-amber-400/90 shadow-md shadow-orange-500/15 group-hover/card:border-orange-500 group-hover/card:-translate-y-1.5 sm:group-hover/card:-translate-y-2 group-hover/card:shadow-2xl group-hover/card:shadow-orange-500/35 ring-1 ring-amber-300/70'
            : product.isCollection
              ? 'border-2 border-indigo-300 shadow-sm shadow-indigo-500/10 hover:border-indigo-500 hover:shadow-xl hover:-translate-y-1'
              : product.isFeatured
                ? 'border-2 border-amber-400/90 shadow-sm shadow-amber-500/15 hover:border-amber-500 hover:shadow-xl hover:-translate-y-1'
                : 'border border-slate-200/90 hover:border-orange-300 hover:shadow-lg hover:-translate-y-1'
        }`}
      >
      {/* Image Area with Store & Status Badges */}
      <div className="relative aspect-4/3 bg-slate-100 overflow-hidden">
        {/* Logo da loja enquanto a foto carrega, quando não há foto ou quando a foto falha */}
        {(!mainImage || mainImageFailed || !mainImageLoaded) && (
          <StoreImagePlaceholder store={product.store} />
        )}

        {/* Primary Image */}
        {mainImage && !mainImageFailed && (
          <div
            className={`w-full h-full transition-opacity duration-300 ease-out ${
              mainImageLoaded ? 'opacity-100' : 'opacity-0'
            }`}
          >
            <img
              ref={mainImgRef}
              src={mainImage}
              alt={product.title}
              referrerPolicy="no-referrer"
              decoding="async"
              className={`w-full h-full object-cover transition-all duration-500 ease-out ${
                secondaryImage && secondaryImageLoaded
                  ? 'group-hover:opacity-0 group-hover:scale-105'
                  : 'group-hover:scale-105'
              }`}
              onLoad={() => setMainImageLoaded(true)}
              onError={() => {
                setMainImageLoaded(false);
                setMainImageFailed(true);
              }}
            />
          </div>
        )}

        {/* Secondary Image on Hover (if available) */}
        {secondaryImage && (
          <img
            ref={secondaryImgRef}
            src={secondaryImage}
            alt={`${product.title} - foto 2`}
            referrerPolicy="no-referrer"
            decoding="async"
            className={`absolute inset-0 w-full h-full object-cover opacity-0 transition-all duration-500 ease-out pointer-events-none ${
              secondaryImageLoaded ? 'group-hover:opacity-100 group-hover:scale-105' : ''
            }`}
            onLoad={() => setSecondaryImageLoaded(true)}
            onError={(e) => {
              const target = e.currentTarget;
              setSecondaryImageLoaded(false);
              target.style.display = 'none';
            }}
          />
        )}

        {/* Store Badge (top left) */}
        <div className="absolute top-2 left-2 sm:top-2.5 sm:left-2.5 z-10">
          <span
            style={{
              backgroundColor: storeConfig.bg,
              color: storeConfig.text,
              borderColor: storeConfig.border,
            }}
            className="inline-flex items-center gap-1 sm:gap-1.5 px-1.5 sm:px-2 py-0.5 rounded-md sm:rounded-lg text-[10px] sm:text-xs font-bold border shadow-xs backdrop-blur-xs"
          >
            <StoreLogo store={product.store} size="xs" />
            <span className="hidden sm:inline text-[11px] font-bold">{product.store}</span>
          </span>
        </div>

        {/* Value/Feature Badge (top right) - Single prioritized, compact badge on mobile */}
        <div className="absolute top-2 right-2 sm:top-2.5 sm:right-2.5 z-10 flex flex-col items-end gap-1">
          {product.isCollection ? (
            <span className="px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-md sm:rounded-lg text-[9px] sm:text-[11px] font-black bg-gradient-to-r from-indigo-600 via-purple-600 to-indigo-600 text-white shadow-xs sm:shadow-md shadow-indigo-500/30 flex items-center gap-1 uppercase tracking-wider">
              <Layers className="w-2.5 h-2.5 sm:w-3 sm:h-3 text-white" />
              <span className="hidden sm:inline">Coleção / Vitrine</span>
              <span className="sm:hidden">Vitrine</span>
            </span>
          ) : isTopFeaturedArea ? (
            <span className="px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-md sm:rounded-lg text-[9px] sm:text-[11px] font-black bg-gradient-to-r from-amber-500 via-orange-500 to-amber-600 text-white shadow-xs sm:shadow-md shadow-orange-500/40 flex items-center gap-1 uppercase tracking-wider">
              <Star className="w-2.5 h-2.5 sm:w-3 sm:h-3 fill-white text-white" />
              <span className="hidden sm:inline">Top Destaque</span>
              <span className="sm:hidden">Top</span>
            </span>
          ) : product.isFeatured ? (
            <span className="px-2 py-0.5 rounded-md sm:rounded-lg text-[9px] sm:text-[11px] font-extrabold bg-gradient-to-r from-amber-500 to-orange-500 text-white shadow-xs flex items-center gap-1">
              <Star className="w-2.5 h-2.5 sm:w-3 sm:h-3 fill-white text-white" />
              <span>Destaque</span>
            </span>
          ) : secondaryBadge ? (
            <span className="px-1.5 sm:px-2 py-0.5 rounded-md text-[9px] sm:text-[11px] font-bold bg-slate-900/80 backdrop-blur-xs text-white">
              {secondaryBadge}
            </span>
          ) : null}

          {/* Secondary badge shown on desktop (sm+) when another badge is already at top right */}
          {!product.isCollection && (isTopFeaturedArea || product.isFeatured) && secondaryBadge && (
            <span className="hidden sm:inline-block px-2 py-0.5 rounded-md text-[10px] font-bold bg-slate-900/80 backdrop-blur-xs text-white">
              {secondaryBadge}
            </span>
          )}
        </div>

        {/* Photo count pill on bottom right when multiple images exist */}
        {product.images && product.images.length > 1 && (
          <div className="absolute bottom-2 right-2 z-10 pointer-events-none group-hover:opacity-0 transition-opacity duration-300">
            <span className="px-1.5 py-0.5 rounded-md text-[10px] font-bold bg-slate-900/60 backdrop-blur-xs text-white shadow-2xs flex items-center gap-0.5">
              <span>📸 {product.images.length}</span>
            </span>
          </div>
        )}

        {/* Quick view overlay hint on hover - ONLY on desktop (sm:flex), hidden on mobile touch screens */}
        <div className="hidden sm:flex absolute inset-x-0 bottom-0 pb-2.5 pt-8 bg-gradient-to-t from-slate-950/75 via-slate-950/25 to-transparent opacity-0 group-hover:opacity-100 transition-opacity items-center justify-center pointer-events-none px-3 text-center z-10">
          <span className="bg-white/95 text-slate-900 px-3 py-1 rounded-full text-[11px] font-bold shadow-md flex items-center gap-1.5 transform translate-y-1 group-hover:translate-y-0 transition-transform">
            {product.isCollection ? (
              <>
                <ExternalLink className="w-3 h-3 text-indigo-600" />
                <span>Explorar Lista Completa</span>
              </>
            ) : (
              <>
                <Eye className="w-3 h-3 text-orange-600" />
                <span>Ver Fotos e Detalhes</span>
              </>
            )}
          </span>
        </div>
      </div>

      {/* Card Content Area */}
      <div className={`${isTopFeaturedArea ? 'p-2.5 sm:p-4' : 'p-3.5 sm:p-4'} flex-1 flex flex-col justify-between`}>
        <div>
          {/* Metadata Row: Category, Secondary Promo Tag & Social Proof */}
          <div className="flex items-center justify-between text-[11px] sm:text-xs text-slate-500 mb-1 sm:mb-1.5 gap-1">
            <div className="flex items-center gap-1 min-w-0">
              <span className="font-semibold text-orange-600 truncate mr-0.5">{product.category}</span>
              {/* Mobile badge indicator when multiple badges exist, cleanly placed below image */}
              {(isTopFeaturedArea || product.isCollection || product.isFeatured) && secondaryBadge && (
                <span className="sm:hidden px-1.5 py-0.5 rounded text-[9px] font-semibold bg-slate-100 text-slate-600 shrink-0">
                  {secondaryBadge}
                </span>
              )}
            </div>
            {parsedRating !== null && (
              <div className="flex items-center gap-1 text-slate-600 font-medium shrink-0">
                <Star className="w-3 h-3 sm:w-3.5 sm:h-3.5 fill-amber-400 text-amber-400" />
                <span className="tabular-nums">{parsedRating}</span>
                {parsedReviewCount !== null && (
                  <span className="text-slate-400 text-[10px] sm:text-[11px]">({parsedReviewCount})</span>
                )}
              </div>
            )}
          </div>

          {/* Product Title */}
          <h3 className={`font-bold text-slate-900 ${isTopFeaturedArea ? 'text-xs sm:text-base' : 'text-sm sm:text-base'} leading-snug line-clamp-2 mb-1.5 sm:mb-2 group-hover:text-orange-600 transition-colors`}>
            {product.title}
          </h3>

          {/* Key Highlight / Catchphrase */}
          {product.highlights && product.highlights.length > 0 && (
            <ul className="text-[11px] sm:text-xs text-slate-600 space-y-1 mb-2 sm:mb-2.5">
              <li className="flex items-start gap-1.5 line-clamp-1">
                <Check className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                <span className="truncate">{product.highlights[0]}</span>
              </li>
              {product.highlights[1] && (
                <li className="flex items-start gap-1.5 line-clamp-1 text-slate-500">
                  <Check className="w-3 h-3 sm:w-3.5 sm:h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                  <span className="truncate">{product.highlights[1]}</span>
                </li>
              )}
            </ul>
          )}

          {/* Price with strikethrough (Ancoragem / Desconto) */}
          {(parsedPrice !== null || parsedOriginalPrice !== null) && (
            <div className="mb-2 sm:mb-2.5 flex items-center gap-1.5 flex-wrap">
              <span className="shrink-0 text-xs sm:text-sm">💰</span>
              {parsedOriginalPrice !== null && (
                <span className="text-slate-400 line-through text-[11px] sm:text-xs">
                  De R$ {parsedOriginalPrice.toFixed(2).replace('.', ',')}
                </span>
              )}
              {parsedPrice !== null && (
                <span className="font-black text-emerald-600 text-xs sm:text-sm">
                  {parsedOriginalPrice !== null ? 'por ' : ''}R$ {parsedPrice.toFixed(2).replace('.', ',')}
                </span>
              )}
            </div>
          )}
        </div>

        {/* Action Button Row */}
        {product.isCollection ? (
          <div className="pt-2 sm:pt-3 border-t border-slate-100">
            <a
              href={product.affiliateUrl}
              target="_blank"
              rel="sponsored nofollow noopener noreferrer"
              onClick={(e) => onDirectStoreClick(product, e)}
              className="no-underline w-full py-2 sm:py-3 px-2.5 sm:px-3 rounded-xl bg-gradient-to-r from-indigo-600 via-purple-600 to-indigo-700 hover:from-indigo-700 hover:to-purple-700 text-white font-extrabold text-[11px] sm:text-sm flex items-center justify-center gap-1.5 sm:gap-2 shadow-md shadow-indigo-500/25 transition-all cursor-pointer min-w-0"
              title={`Explorar lista completa de recomendações em ${product.store}`}
            >
              <span className="truncate">{product.collectionButtonText || 'Explorar Lista de Recomendações'}</span>
              <ExternalLink className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-indigo-200 shrink-0" />
            </a>
          </div>
        ) : (
          <div
            className={`pt-2 sm:pt-3 border-t border-slate-100 grid gap-1.5 sm:gap-2.5 ${
              isTopFeaturedArea ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-2'
            }`}
          >
            {/* Primary View Action */}
            <Link
              href={`/produto/${encodeURIComponent(product.id)}`}
              onClick={(e) => {
                e.stopPropagation();
                if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return;
                e.preventDefault();
                onOpenProduct(product);
              }}
              className={`no-underline w-full py-2 sm:py-2.5 px-2 sm:px-3 rounded-lg sm:rounded-xl font-bold text-[11px] sm:text-xs md:text-sm flex items-center justify-center gap-1 sm:gap-1.5 transition-all cursor-pointer min-w-0 ${
                isTopFeaturedArea
                  ? 'bg-gradient-to-r from-orange-500 to-amber-500 hover:from-orange-600 hover:to-amber-600 text-white shadow-sm shadow-orange-500/25'
                  : 'bg-orange-50 hover:bg-orange-100 text-orange-700'
              }`}
            >
              <span className="whitespace-nowrap font-bold">Ver Detalhes</span>
              <ArrowRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
            </Link>

            {/* Direct Partner Store Shortcut */}
            <a
              href={product.affiliateUrl}
              target="_blank"
              rel="sponsored nofollow noopener noreferrer"
              onClick={(e) => onDirectStoreClick(product, e)}
              className={`no-underline w-full py-2 sm:py-2.5 px-2 sm:px-3 rounded-lg sm:rounded-xl font-bold text-[11px] sm:text-xs md:text-sm flex items-center justify-center gap-1 sm:gap-1.5 transition-all cursor-pointer min-w-0 ${
                isTopFeaturedArea
                  ? 'bg-slate-900 hover:bg-black text-white hover:ring-2 hover:ring-orange-400'
                  : 'bg-slate-900 hover:bg-slate-800 text-white'
              }`}
              title={`Atualizar preço direto no site oficial (${product.store})`}
            >
              <span className="whitespace-nowrap font-bold">Atualizar preço</span>
              <ExternalLink className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-orange-400 shrink-0" />
            </a>
          </div>
        )}
      </div>
    </article>
    </div>
  );
};
