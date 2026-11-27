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
      {/* Product Image Frame (Clean 3:4 Luxury Streetwear View) */}
      <div className={`relative ${aspectRatio} bg-[#121216] overflow-hidden border border-white/10 group-hover:border-white/30 transition-all duration-300 mb-2.5`}>
        <Link href={targetHref} className="block w-full h-full">
          <img
            src={displayImage}
            alt={product.name || 'Iconic Streetwear'}
            onError={() => setImgError(true)}
            className="w-full h-full object-cover filter brightness-[0.96] group-hover:scale-105 transition-transform duration-700 ease-out"
          />
        </Link>

        {/* Top-Left Badge (Sold Out / Custom Badge / Discount) */}
        {isProdOut ? (
          <span className="absolute top-2.5 left-2.5 z-10 px-2 py-0.5 text-[9px] font-mono font-bold uppercase tracking-wider bg-red-600/90 text-white backdrop-blur-md border border-red-500/30">
            Sold Out
          </span>
        ) : product.badge ? (
          <span className="absolute top-2.5 left-2.5 z-10 px-2 py-0.5 text-[9px] font-mono font-bold uppercase tracking-wider bg-white text-black shadow-sm">
            {product.badge}
          </span>
        ) : discountPercent > 0 ? (
          <span className="absolute top-2.5 left-2.5 z-10 px-2 py-0.5 text-[9px] font-mono font-bold uppercase tracking-wider bg-emerald-500 text-black shadow-sm">
            {discountPercent}% OFF
          </span>
        ) : null}

        {/* Top-Right Floating Controls: Wishlist Heart & Quick View */}
        <div className="absolute top-2.5 right-2.5 z-10 flex flex-col gap-1.5">
          {/* Wishlist Heart */}
          <button
            type="button"
            onClick={handleWishlistClick}
            aria-label="Toggle wishlist"
            className="w-8 h-8 rounded-full bg-black/40 backdrop-blur-md border border-white/10 flex items-center justify-center text-white hover:scale-110 transition-transform cursor-pointer"
          >
            <Heart
              className={`w-3.5 h-3.5 transition-colors ${
                isLiked ? 'fill-red-500 text-red-500' : 'text-neutral-300 hover:text-white'
              }`}
            />
          </button>

          {/* Quick View Eye Button */}
          <button
            type="button"
            onClick={handleOpenQuickAdd}
            className="w-8 h-8 rounded-full bg-black/40 backdrop-blur-md border border-white/10 flex items-center justify-center text-white hover:scale-110 opacity-0 group-hover:opacity-100 transition-all cursor-pointer"
            title="Quick View & Add to Bag"
          >
            <Eye className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Quick Add To Bag Hover Button */}
        {!isProdOut && (
          <div className="absolute inset-x-2.5 bottom-2.5 z-10 opacity-100 sm:opacity-0 sm:group-hover:opacity-100 sm:translate-y-2 sm:group-hover:translate-y-0 transition-all duration-300">
            <button
              type="button"
              onClick={handleOpenQuickAdd}
              className="w-full py-2.5 px-3 bg-white text-black hover:bg-neutral-200 text-[11px] font-bold uppercase tracking-widest flex items-center justify-center space-x-2 shadow-2xl backdrop-blur-md transition-all cursor-pointer"
            >
              <ShoppingBag className="w-3.5 h-3.5" />
              <span>ADD TO BAG</span>
            </button>
          </div>
        )}
      </div>

      {/* Product Details Area (Title, Price, Fit, Color Swatches) */}
      <div className="flex flex-col flex-1 justify-between">
        <div>
          {/* Title & Price Row */}
          <div className="flex items-start justify-between gap-2 mb-1">
            <Link
              href={targetHref}
              className="text-xs sm:text-sm font-semibold tracking-wide text-neutral-100 group-hover:text-white transition-colors truncate"
              title={product.name}
            >
              {product.name}
            </Link>
            <div className="flex items-baseline gap-1.5 flex-shrink-0 font-mono">
              <span className="text-xs sm:text-sm font-bold text-neutral-100 whitespace-nowrap">
                {displayPrice}
              </span>
              {displayOriginalPrice && (
                <span className="text-[10px] text-neutral-500 line-through whitespace-nowrap">
                  {displayOriginalPrice}
                </span>
              )}
            </div>
          </div>

          {/* Fit / Category Subtitle + Interactive Color Swatches */}
          <div className="flex items-center justify-between gap-2">
            <p className="text-[11px] text-neutral-400 font-light truncate">
              {product.fit || product.category || 'Oversized Fit'}
            </p>

            {/* Colorway Swatch Dots */}
            {colorsList.length > 1 && (
              <div className="flex items-center gap-1.5 flex-shrink-0">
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
                      className={`w-3 h-3 rounded-full border transition-all cursor-pointer ${
                        isSelected
                          ? 'ring-1 ring-white ring-offset-1 ring-offset-[#08080a] border-transparent scale-110'
                          : 'border-white/30 opacity-70 hover:opacity-100 hover:scale-105'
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
