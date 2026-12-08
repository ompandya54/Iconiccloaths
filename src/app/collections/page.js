'use client';

import React, { useState, useEffect, useRef } from 'react';
import Link from 'next/link';
import dynamic from 'next/dynamic';
import {
  ArrowRight,
  ChevronLeft,
  ChevronRight,
  CheckCircle2,
  Flame,
  Layers,
  ShieldCheck,
  Star,
} from 'lucide-react';
import QuickViewModal from '@/components/QuickViewModal';
import ProductCard from '@/components/ProductCard';
import IconicLoader from '@/components/IconicLoader';
import { getProducts } from '@/app/api/productapi';
import { getActiveSections } from '@/app/api/adminapi';
import { apiRequest } from '@/app/api/api';
import { useCart } from '@/context/CartContext';

// Dynamic import with SSR disabled for Three.js WebGL canvas
const ThreeGarmentShowcase = dynamic(() => import('@/components/ThreeGarmentShowcase'), {
  ssr: false,
  loading: () => <IconicLoader fullScreen={false} text="INITIALIZING 3D ATELIER..." />,
});

function getProductCategoryKeys(product) {
  const keys = [];
  if (product?.category && typeof product.category === 'object') {
    if (product.category._id) keys.push(String(product.category._id).toLowerCase());
    if (product.category.slug) keys.push(String(product.category.slug).toLowerCase());
    if (product.category.name) keys.push(String(product.category.name).toLowerCase());
  } else if (typeof product?.category === 'string' && product.category.trim()) {
    keys.push(product.category.trim().toLowerCase());
  }
  if (product?.categoryName) keys.push(String(product.categoryName).trim().toLowerCase());
  if (product?.categoryLabel) keys.push(String(product.categoryLabel).trim().toLowerCase());
  return [...new Set(keys)];
}

function buildCollectionRows({ categories = [], sections = [], products = [] }) {
  const rows = [];
  const usedTitles = new Set();

  const addRow = (row) => {
    if (!row?.products?.length) return;
    const normTitle = row.title.trim().toLowerCase();
    if (usedTitles.has(normTitle)) return;
    usedTitles.add(normTitle);
    rows.push(row);
  };

  // 1. Live DB Categories matched with active products
  categories.forEach((cat) => {
    const catKeys = [cat._id, cat.slug, cat.name]
      .filter(Boolean)
      .map((v) => String(v).trim().toLowerCase());

    const matched = products.filter((p) => {
      const pKeys = getProductCategoryKeys(p);
      return pKeys.some((pk) => catKeys.includes(pk));
    });

    if (matched.length > 0) {
      addRow({
        id: `col-${cat.slug || cat._id || rows.length}`,
        eyebrow: cat.slug || 'COLLECTION',
        title: cat.name,
        subtitle: cat.description || '',
        href: `/shop?category=${encodeURIComponent(cat.slug || cat.name)}`,
        products: matched,
      });
    }
  });

  // 2. Live Admin Sections (curated drops / collections from DB)
  sections.forEach((sec) => {
    if (Array.isArray(sec.products) && sec.products.length > 0) {
      const catParam = sec.category || sec.filterValue;
      addRow({
        id: `sec-${sec._id || sec.id || rows.length}`,
        eyebrow: sec.badgeText || sec.collectionName || 'CURATED DROP',
        title: sec.title,
        subtitle: sec.subtitle || '',
        href: catParam ? `/shop?category=${encodeURIComponent(catParam)}` : '/shop',
        products: sec.products,
      });
    }
  });

  // 3. Fallback: group directly by product category labels if Categories endpoint had no matches
  if (rows.length === 0 && products.length > 0) {
    const byCategory = new Map();
    products.forEach((p) => {
      const label =
        (typeof p.category === 'object' ? p.category?.name : null) ||
        p.categoryName ||
        p.categoryLabel ||
        (typeof p.category === 'string' ? p.category : '') ||
        'Streetwear';
      const key = label.trim().toLowerCase();
      if (!byCategory.has(key)) {
        byCategory.set(key, { label: label.trim(), items: [] });
      }
      byCategory.get(key).items.push(p);
    });

    byCategory.forEach(({ label, items }, key) => {
      addRow({
        id: `cat-${key.replace(/\s+/g, '-')}`,
        eyebrow: 'COLLECTION',
        title: label,
        subtitle: '',
        href: `/shop?category=${encodeURIComponent(key)}`,
        products: items,
      });
    });
  }

  // 4. If only 0-1 category rows exist, enrich with live DB Themes so multiple collections show
  if (rows.length < 2 && products.length > 0) {
    const byTheme = new Map();
    products.forEach((p) => {
      const theme = (p.theme || '').trim();
      if (!theme) return;
      const key = theme.toLowerCase();
      if (!byTheme.has(key)) {
        byTheme.set(key, { label: theme, items: [] });
      }
      byTheme.get(key).items.push(p);
    });

    byTheme.forEach(({ label, items }, key) => {
      addRow({
        id: `theme-${key.replace(/\s+/g, '-')}`,
        eyebrow: 'AESTHETIC SERIES',
        title: `${label} Collection`,
        subtitle: '',
        href: '/shop',
        products: items,
      });
    });
  }

  return rows;
}

function CollectionSliderRow({ row, index, onQuickView, onAddToCart }) {
  const trackRef = useRef(null);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(true);

  const updateScrollButtons = () => {
    const el = trackRef.current;
    if (!el) return;
    setCanScrollLeft(el.scrollLeft > 8);
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 8);
  };

  useEffect(() => {
    const raf = requestAnimationFrame(updateScrollButtons);
    window.addEventListener('resize', updateScrollButtons);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener('resize', updateScrollButtons);
    };
  }, [row.products.length]);

  const scrollTrack = (direction) => {
    const el = trackRef.current;
    if (!el) return;
    const step = Math.max(el.clientWidth * 0.78, 260);
    el.scrollBy({ left: direction * step, behavior: 'smooth' });
  };

  const numLabel = String(index + 1).padStart(2, '0');
  const hasOverflow = canScrollLeft || canScrollRight;

  return (
    <section
      id={row.id}
      className="py-7 sm:py-9 border-b border-white/[0.07] scroll-mt-24"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Compact Editorial Row Header */}
        <div className="flex items-end justify-between gap-3 mb-4 sm:mb-5">
          <div className="min-w-0 space-y-0.5">
            <span className="text-[10px] font-mono font-bold tracking-[0.26em] text-blue-400 uppercase block">
              {numLabel} // {row.eyebrow}
            </span>
            <div className="flex items-baseline gap-2.5">
              <h2 className="text-lg sm:text-2xl font-serif font-black tracking-tight uppercase text-white truncate">
                {row.title}
              </h2>
              <span className="text-[11px] font-mono text-gray-500 flex-shrink-0">
                ({row.products.length})
              </span>
            </div>
            {row.subtitle && (
              <p className="text-xs text-gray-400 line-clamp-1 max-w-xl">
                {row.subtitle}
              </p>
            )}
          </div>

          {/* Slider Arrows + View All */}
          <div className="flex items-center gap-2 sm:gap-3 flex-shrink-0">
            {hasOverflow && (
              <div className="hidden sm:flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => scrollTrack(-1)}
                  disabled={!canScrollLeft}
                  aria-label={`Scroll ${row.title} left`}
                  className={`w-8 h-8 rounded-full border flex items-center justify-center transition-all ${
                    canScrollLeft
                      ? 'border-white/20 bg-white/5 text-white hover:bg-white hover:text-black'
                      : 'border-white/5 bg-transparent text-white/20 cursor-not-allowed'
                  }`}
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => scrollTrack(1)}
                  disabled={!canScrollRight}
                  aria-label={`Scroll ${row.title} right`}
                  className={`w-8 h-8 rounded-full border flex items-center justify-center transition-all ${
                    canScrollRight
                      ? 'border-white/20 bg-white/5 text-white hover:bg-white hover:text-black'
                      : 'border-white/5 bg-transparent text-white/20 cursor-not-allowed'
                  }`}
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}

            <Link
              href={row.href}
              className="inline-flex items-center gap-1 text-[11px] font-bold uppercase tracking-widest text-gray-300 hover:text-white transition-colors group whitespace-nowrap"
            >
              <span>View All</span>
              <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
            </Link>
          </div>
        </div>

        {/* Horizontal Product Slider */}
        <div
          ref={trackRef}
          onScroll={updateScrollButtons}
          className="flex gap-3.5 sm:gap-5 overflow-x-auto snap-x snap-mandatory scroll-smooth no-scrollbar pb-1"
        >
          {row.products.map((product) => (
            <div
              key={product._id || product.id}
              className="w-[62vw] min-w-[205px] max-w-[260px] sm:w-[calc(33.333%-14px)] sm:max-w-none lg:w-[calc(25%-15px)] flex-shrink-0 snap-start"
            >
              <ProductCard
                product={product}
                onQuickView={onQuickView}
                onAddToCart={onAddToCart}
              />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

export default function CollectionsPage() {
  const { addToCart } = useCart();
  const [collectionRows, setCollectionRows] = useState([]);
  const [loading, setLoading] = useState(true);
  const [quickViewProduct, setQuickViewProduct] = useState(null);

  // Email Newsletter state
  const [emailInput, setEmailInput] = useState('');
  const [isSubscribed, setIsSubscribed] = useState(false);

  // Fetch live Categories, Admin Sections, and Products from DB
  useEffect(() => {
    let cancelled = false;

    async function loadCollectionsData() {
      setLoading(true);
      try {
        const [catRes, secRes, prodRes] = await Promise.allSettled([
          apiRequest('/api/categories'),
          getActiveSections(),
          getProducts({ limit: 80 }),
        ]);

        if (cancelled) return;

        const categories =
          catRes.status === 'fulfilled'
            ? catRes.value?.data || catRes.value?.categories || []
            : [];
        const sections =
          secRes.status === 'fulfilled'
            ? secRes.value?.data || secRes.value?.sections || (Array.isArray(secRes.value) ? secRes.value : [])
            : [];
        const products =
          prodRes.status === 'fulfilled'
            ? prodRes.value?.data || prodRes.value?.products || []
            : [];

        const built = buildCollectionRows({
          categories: Array.isArray(categories) ? categories : [],
          sections: Array.isArray(sections) ? sections : [],
          products: Array.isArray(products) ? products : [],
        });

        setCollectionRows(built);
      } catch (err) {
        console.error('Error fetching collections data:', err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadCollectionsData();
    return () => {
      cancelled = true;
    };
  }, []);

  return (
    <div className="min-h-screen bg-[#08080a] text-white font-sans antialiased selection:bg-white selection:text-black">
      {quickViewProduct && (
        <QuickViewModal
          product={quickViewProduct}
          isOpen={Boolean(quickViewProduct)}
          onClose={() => setQuickViewProduct(null)}
          onAddToCart={addToCart}
        />
      )}

      {/* 3D Real-Time WebGL Wardrobe Exhibit */}
      <ThreeGarmentShowcase modelUrl="/models/model_optimized.glb" />

      {/* Compact Live Collection Jump Strip */}
      {collectionRows.length > 0 && (
        <div className="bg-[#08080a] border-b border-white/10 py-3">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center gap-2 overflow-x-auto no-scrollbar">
            {collectionRows.map((row, idx) => (
              <a
                key={row.id}
                href={`#${row.id}`}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/5 hover:bg-white text-gray-300 hover:text-black text-[11px] font-bold uppercase tracking-wider transition-all border border-white/10 whitespace-nowrap flex-shrink-0"
              >
                <span className="text-[10px] font-mono opacity-60">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <span>{row.title}</span>
              </a>
            ))}
            <Link
              href="/shop"
              className="ml-auto inline-flex items-center gap-1 px-3.5 py-1.5 rounded-full bg-white/10 hover:bg-white text-white hover:text-black text-[11px] font-bold uppercase tracking-wider transition-all border border-white/15 whitespace-nowrap flex-shrink-0"
            >
              <span>All Shop</span>
              <ArrowRight className="w-3 h-3" />
            </Link>
          </div>
        </div>
      )}

      {/* LIVE DB COLLECTION SLIDERS */}
      {loading ? (
        <div className="py-16">
          <IconicLoader fullScreen={false} text="LOADING COLLECTIONS..." />
        </div>
      ) : collectionRows.length === 0 ? (
        <section className="py-16 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-4">
          <p className="text-sm text-gray-400">
            No active collections found right now. Explore the full catalog in the shop.
          </p>
          <Link
            href="/shop"
            className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-white hover:bg-gray-200 text-black font-bold text-xs uppercase tracking-wider transition-all"
          >
            <span>Explore Shop</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </section>
      ) : (
        <div>
          {collectionRows.map((row, index) => (
            <CollectionSliderRow
              key={row.id}
              row={row}
              index={index}
              onQuickView={setQuickViewProduct}
              onAddToCart={addToCart}
            />
          ))}
        </div>
      )}

      {/* COMPACT CRAFT STRIP & VIP DROP LIST */}
      <section className="py-10 sm:py-12 bg-[#060608]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
          {/* 3-Column Compact Fabric Specs */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 sm:gap-4">
            <div className="flex items-center gap-3 bg-[#0b0b10] border border-white/10 rounded-2xl px-4 py-3">
              <Layers className="w-4 h-4 text-blue-400 flex-shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-bold text-white uppercase tracking-wider">240–280 GSM Terry</p>
                <p className="text-[11px] text-gray-400 truncate">Heavyweight structured drape</p>
              </div>
            </div>
            <div className="flex items-center gap-3 bg-[#0b0b10] border border-white/10 rounded-2xl px-4 py-3">
              <ShieldCheck className="w-4 h-4 text-blue-400 flex-shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-bold text-white uppercase tracking-wider">Double Bio-Wash</p>
                <p className="text-[11px] text-gray-400 truncate">Pre-shrunk enzyme finish</p>
              </div>
            </div>
            <div className="flex items-center gap-3 bg-[#0b0b10] border border-white/10 rounded-2xl px-4 py-3">
              <Star className="w-4 h-4 text-blue-400 flex-shrink-0" />
              <div className="min-w-0">
                <p className="text-xs font-bold text-white uppercase tracking-wider">High-Density Puff</p>
                <p className="text-[11px] text-gray-400 truncate">Crack-proof cured prints</p>
              </div>
            </div>
          </div>

          {/* Compact Inline VIP Early Access Bar */}
          <div className="bg-[#0b0b10] border border-white/10 rounded-2xl p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-white/5 border border-white/10 flex items-center justify-center flex-shrink-0">
                <Flame className="w-5 h-5 text-amber-400" />
              </div>
              <div>
                <h3 className="text-sm sm:text-base font-serif font-black uppercase tracking-tight text-white">
                  VIP Early Access Drops
                </h3>
                <p className="text-xs text-gray-400">
                  Private 2-hour early links before limited capsules go public.
                </p>
              </div>
            </div>

            {isSubscribed ? (
              <div className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/30 text-emerald-400 text-xs font-bold uppercase tracking-wider">
                <CheckCircle2 className="w-4 h-4" />
                <span>You&apos;re on the VIP drop list!</span>
              </div>
            ) : (
              <form
                onSubmit={(e) => {
                  e.preventDefault();
                  if (emailInput.trim()) setIsSubscribed(true);
                }}
                className="flex items-center gap-2 w-full md:w-auto"
              >
                <input
                  type="email"
                  value={emailInput}
                  onChange={(e) => setEmailInput(e.target.value)}
                  placeholder="Enter your email..."
                  required
                  className="w-full md:w-64 bg-white/5 border border-white/15 rounded-xl px-3.5 py-2.5 text-xs text-white placeholder-gray-500 outline-none focus:border-white transition-all"
                />
                <button
                  type="submit"
                  className="px-5 py-2.5 bg-white text-black font-bold text-xs uppercase tracking-wider rounded-xl hover:bg-gray-200 transition-all flex-shrink-0 active:scale-95"
                >
                  Join
                </button>
              </form>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
