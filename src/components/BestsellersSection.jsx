'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { ArrowRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { getBestsellers } from '@/app/api/productapi';
import ProductCard from '@/components/ProductCard';

export default function BestsellersSection({ onAddToCart, onQuickView }) {
  const [productsList, setProductsList] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedColors, setSelectedColors] = useState({});
  const [wishlist, setWishlist] = useState({});

  useEffect(() => {
    // Check if the user reloaded/hard-refreshed the page -> clear session to fetch fresh from server
    const isReload =
      typeof window !== 'undefined' &&
      performance.getEntriesByType?.('navigation')?.[0]?.type === 'reload';

    if (isReload) {
      try {
        sessionStorage.removeItem('iconic_bestsellers');
      } catch (e) {}
    } else {
      // Instant 0ms Paint from sessionStorage & SKIP the network call completely while navigating!
      try {
        const cached = sessionStorage.getItem('iconic_bestsellers');
        if (cached) {
          const parsed = JSON.parse(cached);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setProductsList(parsed.slice(0, 4));
            setLoading(false);
            return; // <-- Pure session: SKIP network call!
          }
        }
      } catch (e) {}
    }

    async function loadLiveBestsellers() {
      try {
        setLoading(true);
        const res = await getBestsellers(4);
        const list = res?.data || res?.products || (Array.isArray(res) ? res : []);
        if (Array.isArray(list) && list.length > 0) {
          const limitedList = list.slice(0, 4);
          setProductsList(limitedList);
          try {
            sessionStorage.setItem('iconic_bestsellers', JSON.stringify(limitedList));
          } catch (e) { }
        }
      } catch (err) {
        console.error('Failed to load bestsellers from API:', err);
      } finally {
        setLoading(false);
      }
    }
    loadLiveBestsellers();
  }, []);

  const toggleWishlist = (id) => {
    setWishlist((prev) => ({ ...prev, [id]: !prev[id] }));
  };

  const handleColorChange = (prodId, colorIndex) => {
    setSelectedColors((prev) => ({ ...prev, [prodId]: colorIndex }));
  };

  return (
    <section id="shop" className="pt-6 sm:pt-10 pb-16 sm:pb-24 bg-[#08080a] relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

        {/* Header Bar: BESTSELLERS - OUR ICONS */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 gap-4">
          <div>
            <span className="text-[11px] font-semibold tracking-[0.2em] text-gray-400 uppercase block mb-1">
              BESTSELLERS
            </span>
            <h2 className="font-sans font-black text-3xl sm:text-4xl text-white uppercase tracking-tight">
              OUR ICONS
            </h2>
          </div>

          <div className="flex items-center space-x-6">
            <Link
              href="/shop"
              className="inline-flex items-center space-x-2 text-xs font-bold uppercase tracking-wider text-gray-300 hover:text-white transition-colors"
            >
              <span>View All</span>
              <ArrowRight className="w-4 h-4" />
            </Link>

            <div className="flex items-center space-x-2">
              <button
                aria-label="Previous products"
                className="w-9 h-9 rounded-full border border-white/20 flex items-center justify-center text-white hover:bg-white hover:text-black transition-all"
              >
                <ChevronLeft className="w-4 h-4" />
              </button>
              <button
                aria-label="Next products"
                className="w-9 h-9 rounded-full border border-white/20 flex items-center justify-center text-white hover:bg-white hover:text-black transition-all"
              >
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* 4 Product Cards Grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
          {loading && productsList.length === 0 ? (
            // Skeleton Loading Placeholders
            Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="flex flex-col animate-pulse">
                <div className="aspect-[3/4] bg-neutral-900 border border-white/5 mb-3" />
                <div className="h-3 bg-neutral-800 rounded w-3/4 mb-2" />
                <div className="h-3 bg-neutral-800 rounded w-1/3" />
              </div>
            ))
          ) : (
            productsList.slice(0, 4).map((product) => (
              <ProductCard
                key={product.id || product._id}
                product={product}
                onAddToCart={onAddToCart}
                onQuickView={onQuickView}
              />
            ))
          )}
        </div>

      </div>
    </section>
  );
}
