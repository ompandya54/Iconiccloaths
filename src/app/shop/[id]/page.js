'use client';

import { useState, useEffect } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import QuickViewModal from '@/components/QuickViewModal';
import { getProductById, getProducts, getRelatedProducts } from '@/app/api/productapi';
import { useCart } from '@/context/CartContext';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Star,
  Heart,
  ShoppingBag,
  Ruler,
  ChevronRight,
  Minus,
  Plus,
  Check,
  ArrowLeft,
  Info,
  ChevronDown,
  ShieldCheck,
  Sparkles,
  Truck,
  RefreshCw,
  CheckCircle2
} from 'lucide-react';

export default function ProductDetailPage() {
  const { addToCart, openCart, cartItems } = useCart();
  const params = useParams();
  const router = useRouter();
  const productId = params?.id;

  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Related products & pagination (2 rows = 10 items initially on 5-column grid)
  const [relatedProducts, setRelatedProducts] = useState([]);
  const [visibleRelatedCount, setVisibleRelatedCount] = useState(10);

  // User Selections
  const [selectedColor, setSelectedColor] = useState(null);
  const [selectedSize, setSelectedSize] = useState('M');
  const [quantity, setQuantity] = useState(1);
  const [activeImage, setActiveImage] = useState('');
  const [isWishlisted, setIsWishlisted] = useState(false);
  const [openAccordion, setOpenAccordion] = useState('care');
  const toggleAccordion = (id) => {
    setOpenAccordion((prev) => (prev === id ? null : id));
  };

  // Modals
  const [isSizeChartOpen, setIsSizeChartOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState(null);
  const [addedAnimation, setAddedAnimation] = useState(false);

  // Fetch Product Data & Related Products from API
  useEffect(() => {
    if (!productId) return;

    async function fetchProduct() {
      try {
        setLoading(true);
        setError(null);
        const data = await getProductById(productId);

        const prod = (data && data.success && (data.data || data.product))
          ? (data.data || data.product)
          : (data?._id ? data : null);

        if (prod) {
          setProduct(prod);

          // Set initial active color and image
          const normalizedColors = Array.isArray(prod.colors)
            ? prod.colors.map((c) =>
                typeof c === 'string'
                  ? { name: c, hex: '#0a0a0a', image: prod.image || '/images/prod_minimal.jpg' }
                  : c
              )
            : [];

          if (normalizedColors.length > 0) {
            setSelectedColor(normalizedColors[0]);
            setActiveImage(normalizedColors[0].image || prod.image || '/images/prod_minimal.jpg');
          } else {
            setActiveImage(prod.image || '/images/prod_minimal.jpg');
          }

          const availableSizesList = Array.isArray(prod.sizes) && prod.sizes.length > 0
            ? prod.sizes
            : (Array.isArray(prod.variants) && prod.variants.length > 0
                ? [...new Set(prod.variants.map((v) => v.size).filter(Boolean))]
                : []);

          // Find first available in-stock size for the initial selected color
          const initColorName = (normalizedColors[0]?.name || 'default').toLowerCase();
          let initSize = availableSizesList[0] || 'M';

          if (prod.hasVariants && Array.isArray(prod.variants) && prod.variants.length > 0) {
            const inStockVariant = prod.variants.find((v) => {
              const vColor = (v.color || 'default').toLowerCase();
              return (vColor === initColorName || vColor === 'default') && Number(v.stock) > 0;
            });
            if (inStockVariant?.size) {
              initSize = inStockVariant.size;
            }
          }

          setSelectedSize(initSize);
        } else {
          setError('Product not found');
        }
      } catch (err) {
        console.error('Error fetching product:', err);
        setError('Failed to load product details');
      } finally {
        setLoading(false);
      }
    }

    // Fetch related products based on same category, theme, and fit
    async function fetchRelated() {
      try {
        const relatedRes = await getRelatedProducts(productId, 30);
        let list = [];

        if (relatedRes?.success && Array.isArray(relatedRes.data)) {
          list = relatedRes.data.filter((p) => (p.id || p._id) !== productId);
        }

        // Fallback to general products if related is empty
        if (list.length === 0) {
          const generalRes = await getProducts({ limit: 30 });
          if (generalRes?.success && (generalRes.products || generalRes.data)) {
            list = (generalRes.products || generalRes.data).filter(
              (p) => (p.id || p._id) !== productId
            );
          }
        }

        setRelatedProducts(list);
        setVisibleRelatedCount(10); // 2 rows of 5 cards = 10 items
      } catch (err) {
        console.error('Error fetching related products:', err);
      }
    }

    fetchProduct();
    fetchRelated();
  }, [productId]);

  // Helper to get active variant for (colorName, sizeName)
  const getActiveVariant = (colorName = selectedColor?.name, sizeName = selectedSize) => {
    if (!product?.hasVariants || !Array.isArray(product?.variants) || product.variants.length === 0) {
      return null;
    }
    const cLower = (colorName || 'default').toLowerCase().trim();
    const sUpper = (sizeName || '').toUpperCase().trim();
    return (
      product.variants.find((v) => {
        const vc = (v.color || 'default').toLowerCase().trim();
        const vs = (v.size || '').toUpperCase().trim();
        return vc === cLower && vs === sUpper;
      }) ||
      product.variants.find((v) => {
        const vc = (v.color || '').toLowerCase().trim();
        const vs = (v.size || '').toUpperCase().trim();
        return (!vc || vc === 'default') && vs === sUpper;
      }) ||
      null
    );
  };

  // Cart Add Handler
  const handleAddToCart = () => {
    if (!product || isOutOfStock) return;
    const variant = getActiveVariant(selectedColor?.name, selectedSize);
    const price = variant?.price ? Number(variant.price) : Number(product.price);
    const productToAdd = { ...product, price, maxStock: currentStock };
    const added = addToCart(
      productToAdd,
      selectedColor?.name,
      selectedSize,
      Math.min(quantity, Math.max(1, currentStock))
    );
    if (added !== false) {
      setAddedAnimation(true);
      setTimeout(() => setAddedAnimation(false), 2000);
    }
  };

  // Extract all distinct colors from product.colors and product.variants
  const colorsList = (() => {
    if (!product) return [];
    const list = [];
    const seen = new Set();

    if (Array.isArray(product.colors)) {
      product.colors.forEach((c) => {
        const name = typeof c === 'string' ? c : c?.name;
        if (name && !seen.has(name.toLowerCase())) {
          seen.add(name.toLowerCase());
          list.push(
            typeof c === 'string'
              ? { name: c, hex: '#0a0a0a', image: product.image || '/images/prod_minimal.jpg' }
              : { ...c, hex: c.hex || '#0a0a0a', image: c.image || product.image || '/images/prod_minimal.jpg' }
          );
        }
      });
    }

    if (Array.isArray(product.variants)) {
      product.variants.forEach((v) => {
        const name = v.color;
        if (name && name !== 'Default' && !seen.has(name.toLowerCase())) {
          seen.add(name.toLowerCase());
          list.push({
            name: name,
            hex: '#0a0a0a',
            image: product.image || '/images/prod_minimal.jpg',
          });
        }
      });
    }

    return list;
  })();

  // Only display color picker if product has actual distinct colorways (not just a single dummy 'DEFAULT')
  const hasRealColors =
    colorsList.length > 1 ||
    (colorsList.length === 1 && colorsList[0]?.name && colorsList[0]?.name.toLowerCase() !== 'default');

  // Exact sizes configured for this specific product
  const availableSizes = (() => {
    if (!product) return [];
    const sizes = [];
    if (Array.isArray(product.sizes) && product.sizes.length > 0) {
      product.sizes.forEach((s) => {
        if (s && !sizes.includes(s)) sizes.push(s);
      });
    }
    if (Array.isArray(product.variants) && product.variants.length > 0) {
      product.variants.forEach((v) => {
        if (v.size && !sizes.includes(v.size)) sizes.push(v.size);
      });
    }
    return sizes.length > 0 ? sizes : ['S', 'M', 'L', 'XL'];
  })();

  const activeColorName = (selectedColor?.name || (typeof selectedColor === 'string' ? selectedColor : 'Default')).toLowerCase();

  // Helper: check if a specific size is available & in-stock for the selected color
  const getIsSizeAvailable = (size) => {
    if (!product) return false;

    if (product.hasVariants && Array.isArray(product.variants) && product.variants.length > 0) {
      const sUpper = (size || '').toUpperCase().trim();
      const match = product.variants.find((v) => {
        const vColor = (v.color || 'default').toLowerCase().trim();
        const vSize = (v.size || '').toUpperCase().trim();
        return (vColor === activeColorName || vColor === 'default') && vSize === sUpper;
      });

      if (match) {
        return Number(match.stock) > 0;
      }

      // If variant doesn't exist for this (color, size), it is not available in stock
      return false;
    }

    return Number(product.stock) > 0;
  };

  // Active Variant & Pricing
  const activeVariant = getActiveVariant(selectedColor?.name, selectedSize);
  const currentPrice = activeVariant?.price ? Number(activeVariant.price) : Number(product?.price || 0);
  const currentStock = product?.hasVariants && Array.isArray(product?.variants) && product.variants.length > 0
    ? (activeVariant ? Number(activeVariant.stock) || 0 : 0)
    : (Number(product?.stock) || 0);
  const isOutOfStock = currentStock <= 0;

  // Track if this exact variant is already at maximum in cart
  const inCartItem = cartItems?.find(
    (item) =>
      item.id === (product?.id || product?._id) &&
      (item.selectedColor || '').toLowerCase() === (selectedColor?.name || 'default').toLowerCase() &&
      (item.size || '').toUpperCase() === (selectedSize || '').toUpperCase()
  );
  const inCartQuantity = inCartItem?.quantity || 0;
  const isMaxStockInCart = !isOutOfStock && inCartQuantity >= currentStock;

  // Clamp selected quantity when variant changes or stock updates
  useEffect(() => {
    if (currentStock <= 0) {
      setQuantity(1);
    } else if (quantity > currentStock) {
      setQuantity(currentStock);
    }
  }, [currentStock]);

  // Handle switching colors with automatic size in-stock fallback
  const handleColorSelect = (colorObj) => {
    setSelectedColor(colorObj);
    if (colorObj.image) {
      setActiveImage(colorObj.image);
    }

    const newColorName = (colorObj.name || (typeof colorObj === 'string' ? colorObj : 'default')).toLowerCase();

    if (product.hasVariants && Array.isArray(product.variants) && product.variants.length > 0) {
      const isCurrentSizeInStock = product.variants.some((v) => {
        const vColor = (v.color || 'default').toLowerCase();
        const vSize = (v.size || '').toUpperCase();
        return (vColor === newColorName || vColor === 'default') &&
               vSize === selectedSize?.toUpperCase() &&
               Number(v.stock) > 0;
      });

      if (!isCurrentSizeInStock) {
        const firstAvailable = product?.variants?.find((v) => {
          const vColor = (v.color || 'default').toLowerCase();
          return (vColor === newColorName || vColor === 'default') && Number(v.stock) > 0;
        });

        if (firstAvailable?.size) {
          setSelectedSize(firstAvailable.size);
        }
      }
    }
  };

  const rawImages = colorsList.map((c) => c?.image).filter(Boolean);
  if (product?.image && !rawImages.includes(product.image)) {
    rawImages.unshift(product.image);
  }
  if (Array.isArray(product?.images)) {
    product.images.forEach((img) => {
      if (img && !rawImages.includes(img)) rawImages.push(img);
    });
  }
  const images = rawImages.length > 0 ? rawImages : [product?.image || '/images/prod_minimal.jpg'];

  const effectiveOriginalPrice = activeVariant?.originalPrice
    ? Number(activeVariant.originalPrice)
    : product?.originalPrice
    ? Number(product.originalPrice)
    : 0;

  const discountPercent =
    effectiveOriginalPrice > currentPrice
      ? Math.round(((effectiveOriginalPrice - currentPrice) / effectiveOriginalPrice) * 100)
      : (Number(activeVariant?.discount) || Number(product?.discount) || 0);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0a0a0c] text-white flex flex-col font-sans">
        <div className="flex-1 flex flex-col items-center justify-center py-32">
          <div className="w-10 h-10 border-2 border-white/20 border-t-white rounded-full animate-spin mb-4" />
          <p className="text-xs uppercase tracking-widest text-neutral-400 font-syne animate-pulse">
            Loading Garment Specs...
          </p>
        </div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="min-h-screen bg-[#0a0a0c] text-white flex flex-col font-sans">
        <div className="flex-1 flex flex-col items-center justify-center py-32 px-4 text-center">
          <Info className="w-10 h-10 text-neutral-600 mb-4" />
          <h2 className="text-xl font-bold uppercase tracking-wider font-syne mb-2">Product Not Found</h2>
          <p className="text-neutral-400 text-xs mb-8">The requested streetwear piece could not be located in our current drop.</p>
          <Link
            href="/shop"
            className="px-6 py-2.5 bg-white text-black text-xs font-bold uppercase tracking-widest hover:bg-neutral-200 transition-colors inline-flex items-center gap-2"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Return to Shop
          </Link>
        </div>
      </div>
    );
  }

  const faqItems = [
    {
      id: 'care',
      title: 'Wash & Garment Care Guide',
      content: (
        <ul className="space-y-1.5 list-disc list-inside text-neutral-300 text-xs font-light">
          <li>Machine wash cold inside out with like colors (30°C max recommended).</li>
          <li>Use mild liquid detergent. Avoid harsh bleaching agents or fabric softeners.</li>
          <li>Do not tumble dry high heat. Dry flat in natural shade to preserve silhouette.</li>
          <li>Warm iron inside out only. Never apply direct iron over puff or screen prints.</li>
        </ul>
      ),
    },
    {
      id: 'shipping',
      title: 'Shipping & Delivery Timelines',
      content: (
        <div className="space-y-1.5 text-xs font-light text-neutral-300">
          <p>• <strong>Order Dispatch:</strong> Carefully inspected and dispatched within 24-48 business hours.</p>
          <p>• <strong>Metro Cities:</strong> Express delivery arrives in 2 to 4 business days.</p>
          <p>• <strong>Rest of India:</strong> Standard reliable delivery within 4 to 6 business days.</p>
          <p>• Real-time live SMS & WhatsApp tracking links are dispatched the moment your package leaves our hub.</p>
        </div>
      ),
    },
    {
      id: 'returns',
      title: 'Returns & 7-Day Exchange Policy',
      content: (
        <div className="space-y-1.5 text-xs font-light text-neutral-300">
          <p>• We offer a 100% hassle-free 7-day exchange window from the date of delivery.</p>
          <p>• If you need a size exchange or fit swap, doorstep reverse pickup is scheduled seamlessly.</p>
          <p>• Garments must remain unworn, unwashed, and retained with original tags and packaging intact.</p>
        </div>
      ),
    },
    {
      id: 'sizing',
      title: 'Fit & Silhouette Guide',
      content: (
        <div className="space-y-1.5 text-xs font-light text-neutral-300">
          <p>• This garment is cut in an engineered <strong>{product?.fit || 'Oversized Fit'}</strong> with relaxed drop shoulders and wide boxy chest proportion.</p>
          <p>• <strong>For intended streetwear look:</strong> Select your true standard size.</p>
          <p>• <strong>For a closer regular fit:</strong> Consider selecting one size down.</p>
        </div>
      ),
    },
  ];

  return (
    <div className="min-h-screen bg-[#0a0a0c] text-white flex flex-col font-sans selection:bg-white selection:text-black">
      <main className="flex-1 max-w-6xl mx-auto px-4 sm:px-6 pt-20 pb-16 w-full">
        
        {/* Breadcrumb Bar */}
        <div className="flex items-center text-[11px] text-neutral-400 tracking-wider mb-6 uppercase font-syne">
          <Link href="/" className="hover:text-white transition-colors">Home</Link>
          <ChevronRight className="w-3 h-3 mx-1.5 text-neutral-600" />
          <Link href="/shop" className="hover:text-white transition-colors">Shop</Link>
          <ChevronRight className="w-3 h-3 mx-1.5 text-neutral-600" />
          <span className="text-neutral-200 font-semibold truncate max-w-[200px] sm:max-w-none">
            {product.name}
          </span>
        </div>

        {/* ======================================================== */}
        {/* PRODUCT MAIN DETAIL GRID (SLIMMER PROPORTIONAL GALLERY)  */}
        {/* ======================================================== */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-start justify-center">
          
          {/* Left Column: Image Gallery (Narrower 5-cols & max 410px width) */}
          <div className="lg:col-span-5 flex flex-col-reverse md:flex-row gap-2.5 w-full max-w-[380px] sm:max-w-[410px] mx-auto lg:mx-0">
            
            {/* Thumbnails Column */}
            {images.length > 1 && (
              <div className="flex md:flex-col gap-2 overflow-x-auto md:overflow-y-auto max-h-[460px] scrollbar-none flex-shrink-0">
                {images.map((imgUrl, idx) => (
                  <button
                    key={idx}
                    onClick={() => setActiveImage(imgUrl)}
                    className={`relative w-12 sm:w-13 aspect-[3/4] flex-shrink-0 bg-neutral-900 border overflow-hidden transition-all duration-200 cursor-pointer ${
                      activeImage === imgUrl
                        ? 'border-white ring-1 ring-white'
                        : 'border-white/10 hover:border-white/40 opacity-70 hover:opacity-100'
                    }`}
                  >
                    <img
                      src={imgUrl}
                      alt={`Thumbnail ${idx + 1}`}
                      onError={(e) => { e.currentTarget.src = '/images/prod_minimal.jpg'; }}
                      className="w-full h-full object-cover"
                    />
                  </button>
                ))}
              </div>
            )}

            {/* Main Stage Image Container (Proportional max-height & restrained width) */}
            <div className="relative flex-1 aspect-[3/4] max-h-[460px] sm:max-h-[480px] bg-neutral-950 border border-white/10 overflow-hidden flex items-center justify-center group">
              <img
                src={activeImage || product.image || '/images/prod_minimal.jpg'}
                alt={product.name}
                onError={(e) => { e.currentTarget.src = '/images/prod_minimal.jpg'; }}
                className="w-full h-full object-cover object-center group-hover:scale-102 transition-transform duration-500"
              />

              {/* Badge Tag */}
              <div className="absolute top-3 left-3 z-10 flex flex-col gap-1.5 pointer-events-none">
                <span className="bg-white text-black font-syne font-black text-[9px] uppercase tracking-widest px-2.5 py-0.5 shadow-md">
                  {product.badge || 'BESTSELLER'}
                </span>
                {product.material && (
                  <span className="bg-neutral-950/85 backdrop-blur-xs text-neutral-300 font-mono text-[9px] uppercase tracking-widest px-2 py-0.5 border border-white/10">
                    {product.material.includes('GSM') ? product.material.match(/\d+\s*GSM/i)?.[0] || '240 GSM' : '240 GSM'}
                  </span>
                )}
              </div>

              {/* Wishlist Button */}
              <button
                type="button"
                onClick={() => setIsWishlisted(!isWishlisted)}
                className="absolute top-3 right-3 z-10 w-8 h-8 rounded-full bg-black/60 backdrop-blur-xs border border-white/20 flex items-center justify-center text-white hover:scale-110 transition-all cursor-pointer"
                title={isWishlisted ? 'Remove from Wishlist' : 'Add to Wishlist'}
              >
                <Heart className={`w-4 h-4 transition-colors ${isWishlisted ? 'fill-red-500 text-red-500' : 'text-neutral-300'}`} />
              </button>
            </div>
          </div>

          {/* Right Column: Product Specs & Purchase Panel (Expanded 7-cols) */}
          <div className="lg:col-span-7 flex flex-col space-y-4 max-w-xl">
            
            {/* Category & Title */}
            <div>
              <div className="flex items-center justify-between text-[11px] uppercase tracking-widest text-neutral-400 font-syne mb-1.5">
                <span>{product.categoryLabel || product.category || 'Oversized Streetwear'}</span>
                <span className="flex items-center gap-1 text-amber-400">
                  <Star className="w-3 h-3 fill-amber-400" />
                  <span className="font-bold text-white text-xs">{product.rating || 4.9}</span>
                  <span className="text-neutral-500 text-[10px]">(142)</span>
                </span>
              </div>

              <h1 className="text-xl sm:text-2xl font-black font-syne uppercase tracking-tight text-white leading-tight mb-2">
                {product.name}
              </h1>

              <p className="text-xs text-neutral-400 font-light tracking-wide leading-relaxed line-clamp-3">
                {product.description || 'Crafted from luxury heavyweight organic terry cotton. Ultra-relaxed oversized silhouette designed for modern streetwear enthusiasts.'}
              </p>

              {/* Garment Details & Specs Grid (Minimalist White-Border Rectangles under Description) */}
              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2 sm:gap-2.5 mt-3 pt-3 border-t border-white/10">
                {[
                  { label: 'FABRIC', value: product.material || '240 GSM Cotton' },
                  { label: 'FIT', value: product.fit || 'Oversized Fit' },
                  { label: 'COLLECTION', value: product.subcategory || product.categoryLabel || product.category || 'Drop 01 - Heavyweight' },
                  { label: 'AESTHETIC', value: product.theme || 'Vintage Nostalgia' },
                  { label: 'PRINT', value: product.print || 'High-Density / Puff' },
                  { label: 'NECKLINE', value: product.neckline || 'Ribbed High-Neck' },
                ]
                  .filter((item) => Boolean(item.value))
                  .map((spec, idx) => (
                    <div
                      key={idx}
                      className="px-3.5 py-2.5 border border-white/20 hover:border-white/60 transition-colors bg-transparent flex flex-col justify-center"
                    >
                      <span className="text-[9px] uppercase tracking-widest text-neutral-400 font-syne font-semibold block mb-0.5 truncate">
                        {spec.label}
                      </span>
                      <span
                        className="text-xs font-mono font-bold text-white tracking-wide truncate block"
                        title={spec.value}
                      >
                        {spec.value}
                      </span>
                    </div>
                  ))}
              </div>
            </div>

            {/* Price Row */}
            <div className="flex items-baseline gap-2.5 pb-4 border-b border-white/10">
              <span className="text-2xl font-bold font-mono text-white">
                ₹ {currentPrice.toLocaleString('en-IN')}
              </span>
              {effectiveOriginalPrice > currentPrice && (
                <span className="text-xs font-mono text-neutral-500 line-through">
                  ₹ {effectiveOriginalPrice.toLocaleString('en-IN')}
                </span>
              )}
              {discountPercent > 0 && (
                <span className="text-[10px] font-bold font-syne tracking-wider text-emerald-400 bg-emerald-950/60 border border-emerald-500/30 px-1.5 py-0.5 uppercase">
                  {discountPercent}% OFF
                </span>
              )}
              {isOutOfStock ? (
                <span className="text-[10px] text-rose-400 font-bold uppercase tracking-wider ml-auto bg-rose-950/60 border border-rose-500/30 px-2 py-0.5">
                  Out of Stock
                </span>
              ) : currentStock <= 5 ? (
                <span className="text-[10px] text-amber-400 font-medium uppercase tracking-wider ml-auto">
                  Only {currentStock} left
                </span>
              ) : (
                <span className="text-[10px] text-neutral-500 uppercase tracking-widest ml-auto">
                  Taxes included
                </span>
              )}
            </div>

            {/* Color Swatches Selection (Only shown when real colors exist) */}
            {hasRealColors && (
              <div>
                <div className="flex items-center justify-between text-xs uppercase tracking-wider mb-2">
                  <span className="text-neutral-400 text-[11px]">
                    Color: <strong className="text-white font-semibold">{selectedColor?.name || (typeof selectedColor === 'string' ? selectedColor : 'Default')}</strong>
                  </span>
                </div>
                <div className="flex items-center gap-2.5">
                  {colorsList.map((colorObj, idx) => {
                    const cName = colorObj.name || (typeof colorObj === 'string' ? colorObj : `Color ${idx + 1}`);
                    const cHex = colorObj.hex || '#0a0a0a';
                    const isSelected = (selectedColor?.name === cName) || (selectedColor === colorObj);
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => handleColorSelect(colorObj)}
                        className={`relative w-7 h-7 rounded-full border-2 transition-all p-0.5 cursor-pointer ${
                          isSelected ? 'border-white scale-110 ring-2 ring-white/30' : 'border-white/20 hover:border-white/60'
                        }`}
                        title={cName}
                      >
                        <span
                          className="block w-full h-full rounded-full border border-black/20"
                          style={{ backgroundColor: cHex }}
                        />
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Size Selector (Single unified box with no gap and smooth sliding indicator) */}
            {availableSizes.length > 0 && (
              <div>
                <div className="flex items-center justify-between text-xs uppercase tracking-wider mb-2">
                  <span className="text-neutral-400 text-[11px]">
                    Select Size: <strong className="text-white font-semibold">{selectedSize}</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => setIsSizeChartOpen(true)}
                    className="flex items-center gap-1 text-[11px] text-neutral-300 hover:text-white font-syne uppercase tracking-wider underline underline-offset-4 cursor-pointer"
                  >
                    <Ruler className="w-3 h-3" /> Size Guide
                  </button>
                </div>

                {/* Single continuous box with no gap between size options */}
                <div className="inline-flex items-center p-1 bg-neutral-950 border border-white/20 relative">
                  {availableSizes.map((size) => {
                    const isAvailable = getIsSizeAvailable(size);
                    const isSelected = selectedSize === size;

                    return (
                      <button
                        key={size}
                        type="button"
                        disabled={!isAvailable}
                        onClick={() => {
                          if (isAvailable) setSelectedSize(size);
                        }}
                        title={
                          !isAvailable
                            ? `${size} is out of stock in ${selectedColor?.name || 'this color'}`
                            : `Select size ${size}`
                        }
                        className={`relative min-w-[52px] h-10 px-4 flex items-center justify-center text-xs font-mono font-bold tracking-widest uppercase transition-colors z-10 select-none ${
                          !isAvailable
                            ? 'text-neutral-600 cursor-not-allowed line-through opacity-30'
                            : isSelected
                            ? 'text-black font-black cursor-pointer'
                            : 'text-neutral-300 hover:text-white cursor-pointer'
                        }`}
                      >
                        {isSelected && (
                          <motion.div
                            layoutId="activeSizeSlide"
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
            )}

            {/* Quantity Counter & Add To Cart (Compact Single Row / Stack) */}
            <div className="pt-2 flex items-center gap-3">
              {/* Quantity Counter */}
              <div className={`flex items-center h-11 w-28 bg-neutral-950 border border-white/20 flex-shrink-0 ${
                isOutOfStock ? 'opacity-40 pointer-events-none' : ''
              }`}>
                <button
                  type="button"
                  disabled={isOutOfStock || quantity <= 1}
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  className="px-2.5 h-full text-neutral-400 hover:text-white transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-30"
                >
                  <Minus className="w-3 h-3" />
                </button>
                <span className="flex-1 text-center font-mono font-bold text-xs text-white">
                  {isOutOfStock ? 0 : quantity}
                </span>
                <button
                  type="button"
                  disabled={isOutOfStock || quantity >= currentStock}
                  onClick={() => setQuantity((prev) => Math.min(prev + 1, currentStock))}
                  className="px-2.5 h-full text-neutral-400 hover:text-white transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-30"
                  title={quantity >= currentStock ? `Maximum stock available (${currentStock}) reached` : 'Increase quantity'}
                >
                  <Plus className="w-3 h-3" />
                </button>
              </div>

              {/* Primary Add To Cart Button */}
              <button
                type="button"
                disabled={isOutOfStock || isMaxStockInCart}
                onClick={handleAddToCart}
                className={`flex-1 h-11 text-xs font-bold uppercase tracking-[0.15em] font-syne transition-all flex items-center justify-center gap-2 border ${
                  isOutOfStock
                    ? 'bg-neutral-900 text-neutral-500 border-neutral-800 cursor-not-allowed opacity-60'
                    : isMaxStockInCart
                    ? 'bg-neutral-900 text-amber-400 border-amber-500/30 cursor-not-allowed'
                    : addedAnimation
                    ? 'bg-emerald-600 text-white border-emerald-500 cursor-pointer'
                    : 'bg-white text-black border-white hover:bg-neutral-200 cursor-pointer active:scale-98'
                }`}
              >
                {isOutOfStock ? (
                  <span>Out of Stock</span>
                ) : isMaxStockInCart ? (
                  <span>Max in Bag ({inCartQuantity})</span>
                ) : addedAnimation ? (
                  <>
                    <Check className="w-4 h-4" /> Added To Bag!
                  </>
                ) : (
                  <>
                    <ShoppingBag className="w-4 h-4" /> Add To Bag
                  </>
                )}
              </button>
            </div>

            {/* Quick Micro-Trust Guarantee strip below Add To Bag */}
            <div className="pt-3 flex flex-wrap items-center justify-between gap-2 text-[10px] text-neutral-400 uppercase tracking-wider font-syne border-t border-white/10 mt-1">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" /> 100% Authentic Luxury
              </span>
              <span className="flex items-center gap-1.5">
                <Truck className="w-3.5 h-3.5 text-neutral-300" /> Express Dispatch
              </span>
              <span className="flex items-center gap-1.5">
                <RefreshCw className="w-3.5 h-3.5 text-neutral-300" /> Easy 7-Day Exchange
              </span>
            </div>

          </div>
        </div>

        {/* ======================================================== */}
        {/* BRAND TRUST & INTERACTIVE FAQ ACCORDION SECTION          */}
        {/* ======================================================== */}
        <section className="mt-16 sm:mt-20 pt-12 sm:pt-14 border-t border-white/10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-14 items-start">
            
            {/* Left: Brand Trust & Quality Statement */}
            <div className="lg:col-span-5 flex flex-col space-y-4">
              <h2 className="text-2xl sm:text-3xl font-black font-syne uppercase tracking-tight text-white leading-tight">
                BUILT FOR THE BOLD. <br />
                <span className="text-neutral-400">UNCOMPROMISED QUALITY.</span>
              </h2>

              <p className="text-xs text-neutral-400 font-light leading-relaxed">
                At Iconic Cloths, we treat streetwear as high-art. Every garment is engineered from luxury heavyweight organic combed cotton, crafted to deliver an architectural drape that holds its shape wash after wash. Direct from archive, zero shortcuts.
              </p>

              {/* 4 Trust Feature Cards */}
              <div className="grid grid-cols-2 gap-2.5 pt-2">
                <div className="p-3 bg-neutral-950/60 border border-white/10 hover:border-white/30 transition-colors">
                  <ShieldCheck className="w-4 h-4 text-white mb-2" />
                  <h4 className="text-[11px] font-bold uppercase tracking-wider font-syne text-white mb-0.5">
                    100% Authentic
                  </h4>
                  <p className="text-[10px] text-neutral-400 font-light leading-snug">
                    Verified archive quality & direct craftsmanship.
                  </p>
                </div>

                <div className="p-3 bg-neutral-950/60 border border-white/10 hover:border-white/30 transition-colors">
                  <Sparkles className="w-4 h-4 text-white mb-2" />
                  <h4 className="text-[11px] font-bold uppercase tracking-wider font-syne text-white mb-0.5">
                    240+ GSM Cotton
                  </h4>
                  <p className="text-[10px] text-neutral-400 font-light leading-snug">
                    Heavyweight French Terry with dense structured drape.
                  </p>
                </div>

                <div className="p-3 bg-neutral-950/60 border border-white/10 hover:border-white/30 transition-colors">
                  <Truck className="w-4 h-4 text-white mb-2" />
                  <h4 className="text-[11px] font-bold uppercase tracking-wider font-syne text-white mb-0.5">
                    Express Dispatch
                  </h4>
                  <p className="text-[10px] text-neutral-400 font-light leading-snug">
                    Fast 24-48 hr dispatch with live tracking.
                  </p>
                </div>

                <div className="p-3 bg-neutral-950/60 border border-white/10 hover:border-white/30 transition-colors">
                  <RefreshCw className="w-4 h-4 text-white mb-2" />
                  <h4 className="text-[11px] font-bold uppercase tracking-wider font-syne text-white mb-0.5">
                    7-Day Returns
                  </h4>
                  <p className="text-[10px] text-neutral-400 font-light leading-snug">
                    Hassle-free doorstep size exchanges.
                  </p>
                </div>
              </div>
            </div>

            {/* Right: Smooth Expanding FAQ Accordion */}
            <div className="lg:col-span-7 flex flex-col space-y-3">
              <div className="flex items-center justify-between mb-1 pb-2 border-b border-white/10">
                <span className="text-[10px] font-bold font-syne uppercase tracking-widest text-neutral-400">
                  CARE, DELIVERY & GARMENT FAQS
                </span>
                <span className="text-[10px] text-neutral-500 font-mono uppercase">
                  Click to Expand
                </span>
              </div>

              {faqItems.map((item) => {
                const isOpen = openAccordion === item.id;
                return (
                  <div
                    key={item.id}
                    className={`border transition-colors ${
                      isOpen ? 'border-white/30 bg-neutral-950/80' : 'border-white/15 bg-neutral-950/40 hover:border-white/25'
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => toggleAccordion(item.id)}
                      className="w-full py-4 px-5 flex items-center justify-between text-left cursor-pointer group"
                    >
                      <span className="font-syne font-bold text-xs uppercase tracking-wider text-white group-hover:text-neutral-200 transition-colors">
                        {item.title}
                      </span>
                      <motion.span
                        animate={{ rotate: isOpen ? 180 : 0 }}
                        transition={{ duration: 0.25, ease: 'easeInOut' }}
                        className="text-neutral-400 group-hover:text-white flex-shrink-0 ml-3"
                      >
                        <ChevronDown className="w-4 h-4" />
                      </motion.span>
                    </button>

                    <AnimatePresence initial={false}>
                      {isOpen && (
                        <motion.div
                          key="content"
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.25, ease: [0.25, 1, 0.5, 1] }}
                          className="overflow-hidden"
                        >
                          <div className="px-5 pb-5 pt-1 text-xs text-neutral-300 font-light leading-relaxed border-t border-white/10">
                            {item.content}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}
            </div>

          </div>
        </section>

        {/* ======================================================== */}
        {/* COMPACT RELATED PRODUCTS / SUGGESTIONS SECTION (4-5/ROW) */}
        {/* ======================================================== */}
        {relatedProducts.length > 0 && (
          <section className="mt-16 pt-10 border-t border-white/10">
            <div className="mb-6">
              <h2 className="text-lg sm:text-xl font-black font-syne uppercase tracking-wider text-white">
                MORE LIKE YOUR CHOICE
              </h2>
            </div>

            {/* Compact 4 to 5 Products Per Row Grid */}
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3 sm:gap-4">
              {relatedProducts.slice(0, visibleRelatedCount).map((relProd, idx) => (
                <Link
                  key={relProd.id || relProd._id || idx}
                  href={`/shop/${relProd.id || relProd._id}`}
                  className="group flex flex-col bg-neutral-950/80 border border-white/10 hover:border-white/30 transition-all p-2.5 rounded-none"
                >
                  <div className="relative aspect-[3/4] bg-neutral-900 overflow-hidden mb-2.5">
                    <img
                      src={relProd.image || relProd.colors?.[0]?.image || '/images/prod_minimal.jpg'}
                      alt={relProd.name}
                      onError={(e) => { e.currentTarget.src = '/images/prod_minimal.jpg'; }}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <span className="absolute top-2 left-2 bg-white text-black font-syne text-[8px] font-black px-1.5 py-0.5 uppercase tracking-wider">
                      {relProd.badge || 'HOT'}
                    </span>
                  </div>

                  <h3 className="text-xs font-semibold text-neutral-200 group-hover:text-white truncate">
                    {relProd.name}
                  </h3>
                  
                  <div className="flex items-center justify-between mt-1 text-[11px]">
                    <span className="text-neutral-400 font-mono font-bold">
                      {relProd.formattedPrice || `₹ ${relProd.price}`}
                    </span>
                    <span className="text-[9px] uppercase tracking-wider text-neutral-500 truncate max-w-[70px]">
                      {relProd.category || relProd.fit || 'Streetwear'}
                    </span>
                  </div>
                </Link>
              ))}
            </div>

            {/* "Show More" Button for Progressive 2-Row Pagination */}
            {visibleRelatedCount < relatedProducts.length && (
              <div className="mt-8 flex flex-col items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={() => setVisibleRelatedCount((prev) => prev + 10)}
                  className="px-7 py-2.5 bg-neutral-950 border border-white/20 hover:border-white text-white text-xs font-bold uppercase tracking-widest transition-all hover:bg-white hover:text-black flex items-center gap-2 cursor-pointer active:scale-95"
                >
                  <span>Show More Recommendations</span>
                  <ChevronDown className="w-3.5 h-3.5" />
                </button>
                <span className="text-[10px] text-neutral-500 font-mono">
                  Showing {Math.min(visibleRelatedCount, relatedProducts.length)} of {relatedProducts.length} pieces
                </span>
              </div>
            )}
          </section>
        )}

      </main>

      {/* Size Chart Modal */}
      {isSizeChartOpen && (
        <div className="fixed inset-0 z-50 bg-black/80 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-[#0e0e12] border border-white/20 p-6 sm:p-8 max-w-xl w-full max-h-[90vh] overflow-y-auto relative">
            <button
              type="button"
              onClick={() => setIsSizeChartOpen(false)}
              className="absolute top-4 right-4 text-neutral-400 hover:text-white text-xs"
            >
              ✕
            </button>
            <h3 className="text-base font-bold font-syne uppercase tracking-wider mb-2 text-white flex items-center gap-2">
              <Ruler className="w-4 h-4" /> Heavyweight Oversized Fit Chart
            </h3>
            <p className="text-xs text-neutral-400 mb-5">
              All measurements are in inches. Designed with an intentional boxy drop-shoulder cut.
            </p>

            <table className="w-full text-xs text-left text-neutral-300 border-collapse">
              <thead>
                <tr className="border-b border-white/20 font-syne uppercase text-neutral-400 text-[10px] tracking-widest">
                  <th className="py-2.5 px-2">Size</th>
                  <th className="py-2.5 px-2">Chest (Inches)</th>
                  <th className="py-2.5 px-2">Length (Inches)</th>
                  <th className="py-2.5 px-2">Shoulder (Inches)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10 font-mono">
                <tr><td className="py-2.5 px-2 font-bold text-white">S</td><td className="py-2.5 px-2">42"</td><td className="py-2.5 px-2">28"</td><td className="py-2.5 px-2">21"</td></tr>
                <tr><td className="py-2.5 px-2 font-bold text-white">M</td><td className="py-2.5 px-2">44"</td><td className="py-2.5 px-2">29"</td><td className="py-2.5 px-2">22"</td></tr>
                <tr><td className="py-2.5 px-2 font-bold text-white">L</td><td className="py-2.5 px-2">46"</td><td className="py-2.5 px-2">30"</td><td className="py-2.5 px-2">23"</td></tr>
                <tr><td className="py-2.5 px-2 font-bold text-white">XL</td><td className="py-2.5 px-2">48"</td><td className="py-2.5 px-2">31"</td><td className="py-2.5 px-2">24"</td></tr>
                <tr><td className="py-2.5 px-2 font-bold text-white">XXL</td><td className="py-2.5 px-2">50"</td><td className="py-2.5 px-2">32"</td><td className="py-2.5 px-2">25"</td></tr>
              </tbody>
            </table>

            <button
              type="button"
              onClick={() => setIsSizeChartOpen(false)}
              className="mt-6 w-full py-2.5 bg-white text-black font-syne text-xs font-bold uppercase tracking-widest cursor-pointer"
            >
              Close
            </button>
          </div>
        </div>
      )}

      {/* Quick View Modal */}
      {quickViewProduct && (
        <QuickViewModal product={quickViewProduct} onClose={() => setQuickViewProduct(null)} />
      )}
    </div>
  );
}
