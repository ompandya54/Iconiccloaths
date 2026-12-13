'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Heart, Eye, ShoppingBag } from 'lucide-react';
import { useCart } from '@/context/CartContext';
import QuickViewModal from '@/components/QuickViewModal';

export default function ProductCard({
  product,
  onQuickView,
  onAddToCart,
  isWishlisted,
  onToggleWishlist,
  className = '',
  aspectRatio = 'aspect-[3/4]',
}) {
  let cartCtx = null;
  try {
    cartCtx = useCart();
  } catch (e) {}

  const [internalWishlist, setInternalWishlist] = useState(false);
  const [imgError, setImgError] = useState(false);
  const [activeColorIdx, setActiveColorIdx] = useState(0);
  const [isModalOpen, setIsModalOpen] = useState(false);

  if (!product) return null;

  const prodId = product.id || product._id || '';
  const prodSlug = product.slug || prodId;
  const targetHref = `/shop/${encodeURIComponent(prodSlug)}`;

  // Colors list
  const colorsList = Array.isArray(product.colors) && product.colors.length > 0
    ? product.colors.map((c) => (typeof c === 'string' ? { name: c, hex: '#0a0a0c', image: '' } : c))
    : [];

  const activeColor = colorsList[activeColorIdx] || colorsList[0];

  // Total stock calculation
  const totalStock = Array.isArray(product.variants) && product.variants.length > 0
    ? product.variants.reduce((sum, v) => sum + (Number(v.stock) || 0), 0)
    : (Number(product.stock) || 0);
  const isProdOut = totalStock <= 0;

  // Image source
  const rawImage = activeColor?.image || product.image || product.images?.[0] || '/images/prod_minimal.jpg';
  const displayImage = imgError
    ? '/images/prod_minimal.jpg'
    : (typeof rawImage === 'string' ? rawImage.replace(/^http:\/\//i, 'https://') : '/images/prod_minimal.jpg');

  // Second gallery image, revealed on hover when the product has one
  const rawSecondary = Array.isArray(product.images)
    ? product.images.find((src) => typeof src === 'string' && src && src !== rawImage)
    : null;
  const secondaryImage = !imgError && rawSecondary ? rawSecondary.replace(/^http:\/\//i, 'https://') : null;

  // Pricing & Discounts
  const priceNum = Number(product.price) || 0;
  const originalPriceNum = Number(product.originalPrice) || 0;
  const hasDiscount = originalPriceNum > priceNum;
  const displayPrice = product.formattedPrice || `₹${priceNum.toLocaleString('en-IN')}`;
  const displayOriginalPrice = hasDiscount ? `₹${originalPriceNum.toLocaleString('en-IN')}` : null;
  const discountPercent = hasDiscount
    ? Math.round(((originalPriceNum - priceNum) / originalPriceNum) * 100)
    : (Number(product.discount) || 0);

  // Sync internal wishlist state from localStorage if not controlled externally
  useEffect(() => {
    if (isWishlisted !== undefined) return;
    try {
      const stored = JSON.parse(localStorage.getItem('iconic_wishlist') || '[]');
      if (prodId && Array.isArray(stored) && stored.includes(prodId)) {
        setInternalWishlist(true);
      }
    } catch (e) {}
  }, [prodId, isWishlisted]);

  const handleWishlistClick = (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (onToggleWishlist) {
      onToggleWishlist(prodId);
    } else {
      setInternalWishlist((prev) => {
        const next = !prev;
        try {
          const stored = JSON.parse(localStorage.getItem('iconic_wishlist') || '[]');
          const set = new Set(Array.isArray(stored) ? stored : []);
          if (next) set.add(prodId);
          else set.delete(prodId);
          localStorage.setItem('iconic_wishlist', JSON.stringify(Array.from(set)));
        } catch (err) {}
        return next;
      });
    }
  };

  const isLiked = isWishlisted !== undefined ? isWishlisted : internalWishlist;

  const handleOpenQuickAdd = (e) => {
    if (e) {
      e.preventDefault();
      e.stopPropagation();
    }
    if (onQuickView) {
      onQuickView(product);
    } else {
      setIsModalOpen(true);
    }
  };

  return (
    <div className={`group flex flex-col justify-between ${className}`}>
      {/* Product image frame */}
      <div className={`relative ${aspectRatio} bg-[#111114] overflow-hidden mb-3`}>
        <Link
          href={targetHref}
          className="block w-full h-full focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-white"
        >
          <img
            src={displayImage}
            alt={product.name || 'Iconic Streetwear'}
            loading="lazy"
            onError={() => setImgError(true)}
            className={`absolute inset-0 w-full h-full object-cover transition-all duration-[900ms] ease-[cubic-bezier(0.22,1,0.36,1)] ${
              secondaryImage ? 'sm:group-hover:opacity-0' : 'group-hover:scale-[1.04]'
            } ${isProdOut ? 'opacity-60' : ''}`}
          />
          {secondaryImage && (
            <img
              src={secondaryImage}
              alt=""
              aria-hidden="true"
              loading="lazy"
              className="absolute inset-0 w-full h-full object-cover opacity-0 scale-[1.04] transition-all duration-[900ms] ease-[cubic-bezier(0.22,1,0.36,1)] sm:group-hover:opacity-100 sm:group-hover:scale-100"
            />
          )}
        </Link>

        {/* Top-left badge: sold out, custom badge, or real discount */}
        {isProdOut ? (
          <span className="absolute top-3 left-3 z-10 px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.08em] bg-[#08080a] text-[#e8e6e1]">
            Sold out
          </span>
        ) : product.badge ? (
          <span className="absolute top-3 left-3 z-10 px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.08em] bg-[#e8e6e1] text-black">
            {product.badge}
          </span>
        ) : discountPercent > 0 ? (
          <span className="absolute top-3 left-3 z-10 px-2 py-1 text-[10px] font-semibold tracking-[0.04em] bg-[#e8e6e1] text-black tabular-nums">
            −{discountPercent}%
          </span>
        ) : null}

        {/* Top-right controls: wishlist & quick view */}
        <div className="absolute top-2 right-2 z-10 flex flex-col">
          <button
            type="button"
            onClick={handleWishlistClick}
            aria-label={isLiked ? 'Remove from wishlist' : 'Add to wishlist'}
            aria-pressed={isLiked}
            className="w-9 h-9 flex items-center justify-center text-white cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
          >
            <Heart
              className={`w-[18px] h-[18px] drop-shadow-[0_1px_3px_rgba(0,0,0,0.6)] transition-transform duration-300 hover:scale-110 ${
                isLiked ? 'fill-white text-white' : 'text-white/90'
              }`}
              strokeWidth={1.5}
            />
          </button>

          <button
            type="button"
            onClick={handleOpenQuickAdd}
            aria-label={`Quick view ${product.name || 'product'}`}
            className="w-9 h-9 flex items-center justify-center text-white opacity-0 group-hover:opacity-100 focus-visible:opacity-100 transition-opacity cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-white"
          >
            <Eye className="w-[18px] h-[18px] drop-shadow-[0_1px_3px_rgba(0,0,0,0.6)]" strokeWidth={1.5} />
          </button>
        </div>

        {/* Quick add bar */}
        {!isProdOut && (
          <div className="absolute inset-x-0 bottom-0 z-10 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-within:opacity-100 sm:translate-y-full sm:group-hover:translate-y-0 sm:focus-within:translate-y-0 transition-all duration-500 ease-[cubic-bezier(0.22,1,0.36,1)]">
            <button
              type="button"
              onClick={handleOpenQuickAdd}
              className="w-full py-3 px-3 bg-[#e8e6e1]/95 text-black hover:bg-white text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-4 focus-visible:outline-black"
            >
              <ShoppingBag className="w-3.5 h-3.5" strokeWidth={1.75} />
              <span>Add to bag</span>
            </button>
          </div>
        )}
      </div>

      {/* Details: name, price, fit, colours */}
      <div className="flex flex-col flex-1 justify-between">
        <div>
          <div className="flex items-start justify-between gap-3 mb-1">
            <Link
              href={targetHref}
              className="text-[13px] sm:text-sm font-medium text-[#e8e6e1] capitalize truncate hover:underline underline-offset-4 decoration-white/40"
              title={product.name}
            >
              {product.name}
            </Link>
            <div className="flex items-baseline gap-1.5 flex-shrink-0 tabular-nums">
              <span className="text-[13px] sm:text-sm font-semibold text-[#e8e6e1] whitespace-nowrap">
                {displayPrice}
              </span>
              {displayOriginalPrice && (
                <span className="text-[11px] text-[#8a8d9b] line-through whitespace-nowrap">
                  {displayOriginalPrice}
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center justify-between gap-2">
            <p className="text-xs text-[#8a8d9b] truncate">
              {product.fit || product.category || 'Oversized Fit'}
            </p>

            {colorsList.length > 1 && (
              <div className="flex items-center gap-2 flex-shrink-0">
                {colorsList.map((c, idx) => {
                  const isSelected = activeColorIdx === idx;
                  const cHex = c.hex || '#0a0a0c';
                  return (
                    <button
                      key={c.name || idx}
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        setActiveColorIdx(idx);
                      }}
                      aria-label={`Show ${c.name || 'colour'}`}
                      aria-pressed={isSelected}
                      className={`w-2.5 h-2.5 rounded-full transition-all cursor-pointer focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
                        isSelected
                          ? 'ring-1 ring-[#e8e6e1] ring-offset-2 ring-offset-[#08080a]'
                          : 'ring-1 ring-white/25 opacity-80 hover:opacity-100'
                      }`}
                      style={{ backgroundColor: cHex }}
                      title={c.name}
                    />
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Self-contained Quick Add Modal if parent didn't provide onQuickView */}
      {!onQuickView && isModalOpen && (
        <QuickViewModal
          product={product}
          onClose={() => setIsModalOpen(false)}
          onAddToCart={onAddToCart || cartCtx?.addToCart}
        />
      )}
    </div>
  );
}
