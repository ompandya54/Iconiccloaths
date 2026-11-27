'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { X, ShoppingBag, Check, ArrowRight, Minus, Plus } from 'lucide-react';
import { motion } from 'framer-motion';
import { useCart } from '@/context/CartContext';

export default function QuickViewModal({ product, onClose, onAddToCart }) {
  const cartCtx = useCart();
  const effectiveAddToCart = onAddToCart || cartCtx?.addToCart;

  const [selectedColorIdx, setSelectedColorIdx] = useState(0);
  const [selectedSize, setSelectedSize] = useState('L');
  const [quantity, setQuantity] = useState(1);
  const [added, setAdded] = useState(false);

  // Normalize colors list
  const colorsList = Array.isArray(product?.colors) && product.colors.length > 0
    ? product.colors.map((c) => (typeof c === 'string' ? { name: c, hex: '#0a0a0c', image: '' } : c))
    : [{ name: 'Default', hex: '#0a0a0c', image: product?.image || '/images/prod_minimal.jpg' }];

  const activeColor = colorsList[selectedColorIdx] || colorsList[0];

  // Available Sizes
  const availableSizes = (() => {
    if (!product) return ['S', 'M', 'L', 'XL'];
    const list = [];
    if (Array.isArray(product.sizes) && product.sizes.length > 0) {
      product.sizes.forEach((s) => { if (s && !list.includes(s)) list.push(s); });
    }
    if (Array.isArray(product.variants) && product.variants.length > 0) {
      product.variants.forEach((v) => { if (v.size && !list.includes(v.size)) list.push(v.size); });
    }
    return list.length > 0 ? list : ['S', 'M', 'L', 'XL'];
  })();

  // Check if product has variants (check variants array directly, do not rely on missing hasVariants boolean)
  const hasVariants = Array.isArray(product?.variants) && product.variants.length > 0;

  // Helper to get active variant for (colorName, sizeName)
  const getActiveVariant = (colorName = activeColor?.name, sizeName = selectedSize) => {
    if (!hasVariants) {
      return null;
    }
    const cLower = (colorName || 'default').toLowerCase().trim();
    const sUpper = (sizeName || '').toUpperCase().trim();

    // 1. Exact match by both color and size
    const exact = product.variants.find((v) => {
      const vc = (v.color || 'default').toLowerCase().trim();
      const vs = (v.size || '').toUpperCase().trim();
      return vc === cLower && vs === sUpper;
    });
    if (exact) return exact;

    // 2. Match by default/empty color and size
    const defaultColorMatch = product.variants.find((v) => {
      const vc = (v.color || '').toLowerCase().trim();
      const vs = (v.size || '').toUpperCase().trim();
      return (!vc || vc === 'default') && vs === sUpper;
    });
    if (defaultColorMatch) return defaultColorMatch;

    // 3. Fallback: match by size alone
    const sizeMatch = product.variants.find((v) => (v.size || '').toUpperCase().trim() === sUpper);
    if (sizeMatch) return sizeMatch;

    return product.variants[0] || null;
  };

  // Active image
  const rawImage = activeColor?.image || product?.image || product?.images?.[0] || '/images/prod_minimal.jpg';
  const displayImage = typeof rawImage === 'string' ? rawImage.replace(/^http:\/\//i, 'https://') : '/images/prod_minimal.jpg';

  // Dynamic active variant, pricing & stock
  const activeVariant = getActiveVariant(activeColor?.name, selectedSize);

  // Dynamic unit price: active variant price takes priority, fallback to product base price
  const unitPrice = activeVariant?.price
    ? Number(activeVariant.price)
    : Number(product?.price) || 0;

  // Dynamic original price (MRP) for strike-through discount
  const unitOriginalPrice = activeVariant?.originalPrice
    ? Number(activeVariant.originalPrice)
    : product?.originalPrice
    ? Number(product.originalPrice)
    : 0;

  const hasDiscount = unitOriginalPrice > unitPrice;
  const discountPercent = hasDiscount
    ? Math.round(((unitOriginalPrice - unitPrice) / unitOriginalPrice) * 100)
    : (Number(activeVariant?.discount) || Number(product?.discount) || 0);

  const displayPrice = `₹${unitPrice.toLocaleString('en-IN')}`;
  const displayOriginalPrice = hasDiscount ? `₹${unitOriginalPrice.toLocaleString('en-IN')}` : null;
  const totalPrice = unitPrice * quantity;

  // Stock check for active color and selected size
  const currentStock = hasVariants
    ? (activeVariant ? Number(activeVariant.stock) || 0 : 0)
    : (Number(product?.stock) || 0);
  const isOutOfStock = currentStock <= 0;

  // Set default selected size to first in-stock size when product changes
  useEffect(() => {
    if (!product) return;
    const initialColorName = (colorsList[0]?.name || 'default').toLowerCase().trim();
    if (hasVariants) {
      const inStockVariant = product.variants.find((v) => {
        const vc = (v.color || 'default').toLowerCase().trim();
        return (vc === initialColorName || vc === 'default') && Number(v.stock) > 0;
      });
      if (inStockVariant?.size) {
        setSelectedSize(inStockVariant.size);
        return;
      }
    }
    if (availableSizes.length > 0 && !availableSizes.includes(selectedSize)) {
      setSelectedSize(availableSizes[0] || 'L');
    }
  }, [product]);

  // Clamp quantity when variant changes or stock updates
  useEffect(() => {
    if (!product) return;
    if (currentStock <= 0) {
      setQuantity(1);
    } else if (quantity > currentStock) {
      setQuantity(currentStock);
    }
  }, [product, currentStock, quantity]);

  const getIsSizeInStock = (size) => {
    if (!hasVariants) {
      return Number(product?.stock) > 0;
    }
    const cLower = (activeColor?.name || 'default').toLowerCase().trim();
    const sUpper = (size || '').toUpperCase().trim();
    const match = product.variants.find((v) => {
      const vc = (v.color || 'default').toLowerCase().trim();
      const vs = (v.size || '').toUpperCase().trim();
      return (vc === cLower || vc === 'default') && vs === sUpper;
    }) || product.variants.find((v) => {
      const vs = (v.size || '').toUpperCase().trim();
      return vs === sUpper;
    });
    return match ? Number(match.stock) > 0 : false;
  };

  // Color selection with automatic size fallback if current size is out of stock in new color
  const handleColorChange = (index) => {
    setSelectedColorIdx(index);
    const targetColor = colorsList[index];
    const targetColorName = (targetColor?.name || 'default').toLowerCase().trim();

    if (hasVariants) {
      const isCurrentSizeAvailable = product.variants.some((v) => {
        const vc = (v.color || 'default').toLowerCase().trim();
        const vs = (v.size || '').toUpperCase().trim();
        return (vc === targetColorName || vc === 'default') &&
          vs === (selectedSize || '').toUpperCase().trim() &&
          Number(v.stock) > 0;
      });

      if (!isCurrentSizeAvailable) {
        const firstInStock = product.variants.find((v) => {
          const vc = (v.color || 'default').toLowerCase().trim();
          return (vc === targetColorName || vc === 'default') && Number(v.stock) > 0;
        });
        if (firstInStock?.size) {
          setSelectedSize(firstInStock.size);
        }
      }
    }
  };

  const handleAdd = () => {
    if (isOutOfStock || !effectiveAddToCart || !product) return;
    effectiveAddToCart(
      {
        ...product,
        price: unitPrice,
        originalPrice: unitOriginalPrice,
        maxStock: currentStock,
        image: displayImage,
        sku: activeVariant?.sku || product.sku,
        variantId: activeVariant?._id,
      },
      activeColor.name,
      selectedSize,
      quantity
    );
    setAdded(true);
    setTimeout(() => {
      setAdded(false);
      if (onClose) onClose();
    }, 1200);
  };

  const prodSlug = product?.slug || product?.id || product?._id || '';

  // Return null if no product is selected (AFTER all React Hooks have executed)
  if (!product) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 overflow-y-auto">
      {/* Light Backdrop (halka blur aur subtle darkness) */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={onClose}
        className="fixed inset-0 bg-black/60 backdrop-blur-[3px] transition-opacity cursor-pointer"
      />

      {/* Compact Modal Dialog (max-w-2xl aur clean compact spacing) */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95, y: 15 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: 15 }}
        transition={{ type: 'spring', stiffness: 380, damping: 28 }}
        data-lenis-prevent
        className="relative z-10 w-full max-w-2xl bg-[#0f0f13] border border-white/15 rounded-xl overflow-hidden shadow-[0_20px_50px_rgba(0,0,0,0.85)] grid grid-cols-1 sm:grid-cols-12 my-auto"
      >
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          className="absolute top-3 right-3 z-30 p-1.5 text-neutral-400 hover:text-white bg-black/50 hover:bg-black/80 rounded-full border border-white/10 transition-colors"
          title="Close (ESC)"
        >
          <X className="w-4 h-4" />
        </button>

        {/* LEFT COLUMN: PRODUCT IMAGE (5 Cols on SM+) */}
        <div className="sm:col-span-5 relative aspect-[3/4] sm:aspect-auto sm:min-h-[380px] bg-black/40 overflow-hidden border-b sm:border-b-0 sm:border-r border-white/10 group">
          <img
            src={displayImage}
            alt={product.name}
            className="w-full h-full object-cover filter brightness-[0.98] group-hover:scale-105 transition-transform duration-500 ease-out"
          />

          {/* Top-Left Badge */}
          <div className="absolute top-2.5 left-2.5 z-10 flex flex-col gap-1">
            {isOutOfStock ? (
              <span className="px-2 py-0.5 text-[9px] font-mono font-bold uppercase tracking-wider bg-red-600 text-white rounded-none">
                SOLD OUT
              </span>
            ) : product.badge ? (
              <span className="px-2 py-0.5 text-[9px] font-mono font-bold uppercase tracking-wider bg-white text-black shadow-sm rounded-none">
                {product.badge}
              </span>
            ) : discountPercent > 0 ? (
              <span className="px-2 py-0.5 text-[9px] font-mono font-bold uppercase tracking-wider bg-emerald-500 text-black shadow-sm rounded-none">
                {discountPercent}% OFF
              </span>
            ) : null}
          </div>
        </div>

        {/* RIGHT COLUMN: DETAILS, OPTIONS & ADD TO BAG (7 Cols on SM+) */}
        <div className="sm:col-span-7 p-4 sm:p-5 flex flex-col justify-between space-y-3.5">
          <div>
            {/* Category Subtitle */}
            <div className="flex items-center space-x-2 text-[9px] font-mono uppercase tracking-[0.2em] text-neutral-400 mb-1">
              <span>ICONIC ATELIER</span>
              <span>//</span>
              <span className="text-white">{product.fit || product.category || 'OVERSIZED FIT'}</span>
            </div>

            {/* Clean, Natural Balanced Title Font (no squished/stretched look) */}
            <h2 className="font-sans text-base sm:text-lg font-bold text-white uppercase tracking-wider leading-snug">
              {product.name}
            </h2>

            {/* Pricing Row */}
            <div className="flex items-baseline space-x-2.5 mt-1.5 flex-wrap">
              <span className="text-xl font-bold text-white font-mono">
                {displayPrice}
              </span>
              {displayOriginalPrice && (
                <span className="text-xs text-neutral-500 line-through font-mono">
                  {displayOriginalPrice}
                </span>
              )}
              {hasDiscount && (
                <span className="text-[11px] font-semibold text-emerald-400 font-mono">
                  SAVE {discountPercent}%
                </span>
              )}
              {quantity > 1 && (
                <span className="text-[11px] text-neutral-400 font-mono pl-2 border-l border-white/10">
                  Total: <strong className="text-white font-bold font-mono">₹{totalPrice.toLocaleString('en-IN')}</strong>
                </span>
              )}
            </div>

            {/* Fabric Spec Note */}
            <p className="text-[11px] text-neutral-400 mt-1.5 leading-relaxed font-light">
              Heavyweight 240+ GSM combed cotton • Boxy drop-shoulder silhouette.
            </p>

            {/* COLORWAY SELECTOR */}
            {colorsList.length > 0 && (
              <div className="mt-3 pt-3 border-t border-white/10">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[11px] font-mono font-semibold uppercase tracking-wider text-neutral-300">
                    COLOR: <span className="text-white font-sans font-bold">{activeColor.name}</span>
                  </span>
                  <span className="text-[9px] font-mono text-neutral-500">
                    {colorsList.length} {colorsList.length === 1 ? 'Colorway' : 'Colorways'}
                  </span>
                </div>
                <div className="flex items-center space-x-2.5">
                  {colorsList.map((c, i) => (
                    <button
                      key={c.name || i}
                      type="button"
                      onClick={() => handleColorChange(i)}
                      className={`w-5 h-5 rounded-full border transition-all cursor-pointer ${selectedColorIdx === i
                          ? 'ring-2 ring-white ring-offset-2 ring-offset-[#0f0f13] border-transparent scale-110'
                          : 'border-white/30 opacity-70 hover:opacity-100 hover:scale-105'
                        }`}
                      style={{ backgroundColor: c.hex || '#0a0a0c' }}
                      title={c.name}
                    />
                  ))}
                </div>
              </div>
            )}

            {/* SIZE SELECTOR */}
            <div className="mt-3 pt-3 border-t border-white/10">
              <div className="flex items-center justify-between mb-2">
                <span className="text-[11px] font-mono font-semibold uppercase tracking-wider text-neutral-300">
                  SIZE: <span className="text-white font-sans font-bold">{selectedSize}</span>
                </span>
                {/* Real-time stock status */}
                <span className={`text-[9px] font-mono ${isOutOfStock
                    ? 'text-red-400'
                    : currentStock <= 5
                      ? 'text-amber-400'
                      : 'text-emerald-400'
                  }`}>
                  {isOutOfStock
                    ? 'Out of Stock'
                    : currentStock <= 5
                      ? `Only ${currentStock} Left`
                      : 'In Stock'}
                </span>
              </div>

              {/* Compact Size Pills with Smooth Sliding Indicator */}
              <div className="inline-flex items-center p-0.5 bg-black/60 border border-white/15 relative rounded-none">
                {availableSizes.map((size) => {
                  const inStock = getIsSizeInStock(size);
                  const isSelected = selectedSize === size;
                  return (
                    <button
                      key={size}
                      type="button"
                      disabled={!inStock}
                      onClick={() => setSelectedSize(size)}
                      className={`relative min-w-[38px] h-7 px-2.5 flex items-center justify-center text-[11px] font-mono font-bold tracking-wider uppercase transition-colors z-10 select-none ${!inStock
                          ? 'text-neutral-600 cursor-not-allowed line-through opacity-30'
                          : isSelected
                            ? 'text-black font-black cursor-pointer'
                            : 'text-neutral-300 hover:text-white cursor-pointer'
                        }`}
                      title={!inStock ? `${size} is out of stock` : `Select ${size}`}
                    >
                      {isSelected && (
                        <motion.div
                          layoutId="quickAddSizeSlideCompact"
                          className="absolute inset-0 bg-white shadow-sm z-0"
                          transition={{
                            type: 'spring',
                            stiffness: 450,
                            damping: 35,
                            mass: 0.8,
                          }}
                        />
                      )}
                      <span className="relative z-10">{size}</span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* QUANTITY ROW */}
            <div className="mt-3 pt-3 border-t border-white/10 flex items-center justify-between">
              <span className="text-[11px] font-mono font-semibold uppercase tracking-wider text-neutral-300">
                QUANTITY:
              </span>
              <div className="flex items-center border border-white/20 bg-black/40">
                <button
                  type="button"
                  disabled={quantity <= 1}
                  onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                  className="w-7 h-7 flex items-center justify-center text-neutral-300 hover:text-white hover:bg-white/10 disabled:opacity-30 disabled:hover:bg-transparent transition-colors"
                >
                  <Minus className="w-3 h-3" />
                </button>
                <span className="w-8 text-center font-mono font-bold text-xs text-white">
                  {quantity}
                </span>
                <button
                  type="button"
                  disabled={quantity >= Math.min(10, currentStock || 10)}
                  onClick={() => setQuantity((q) => q + 1)}
                  className="w-7 h-7 flex items-center justify-center text-neutral-300 hover:text-white hover:bg-white/10 disabled:opacity-30 disabled:hover:bg-transparent transition-colors"
                >
                  <Plus className="w-3 h-3" />
                </button>
              </div>
            </div>
          </div>

          {/* ACTIONS: ADD TO BAG & FULL DETAILS LINK */}
          <div className="space-y-2 pt-2">
            <button
              type="button"
              disabled={isOutOfStock}
              onClick={handleAdd}
              className={`w-full py-3 px-4 text-xs font-bold uppercase tracking-widest transition-all flex items-center justify-center space-x-2 shadow-lg cursor-pointer ${isOutOfStock
                  ? 'bg-neutral-900 text-neutral-500 border border-neutral-800 cursor-not-allowed opacity-60'
                  : added
                    ? 'bg-emerald-600 text-white'
                    : 'bg-white text-black hover:bg-neutral-200'
                }`}
            >
              {isOutOfStock ? (
                <span>OUT OF STOCK</span>
              ) : added ? (
                <>
                  <Check className="w-4 h-4" />
                  <span>ADDED TO BAG</span>
                </>
              ) : (
                <>
                  <ShoppingBag className="w-3.5 h-3.5" />
                  <span>ADD TO BAG • ₹{totalPrice.toLocaleString('en-IN')}</span>
                </>
              )}
            </button>

            <div className="text-center pt-0.5">
              <Link
                href={`/shop/${encodeURIComponent(prodSlug)}`}
                onClick={onClose}
                className="inline-flex items-center space-x-1 text-[10px] font-mono uppercase tracking-wider text-neutral-400 hover:text-white transition-colors"
              >
                <span>View Full Details</span>
                <ArrowRight className="w-3 h-3" />
              </Link>
            </div>
          </div>

        </div>
      </motion.div>
    </div>
  );
}
