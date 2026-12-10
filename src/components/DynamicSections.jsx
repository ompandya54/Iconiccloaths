'use client';

import { useState, useEffect } from 'react';
import Link from 'next/link';
import { ArrowRight, Clock } from 'lucide-react';
import { getActiveSections } from '@/app/api/adminapi';
import ProductCard from '@/components/ProductCard';

export default function DynamicSections({ onAddToCart, onQuickView }) {
  const [sections, setSections] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    // Check if user reloaded/hard-refreshed the page -> clear session to fetch fresh from server
    const isReload =
      typeof window !== 'undefined' &&
      performance.getEntriesByType?.('navigation')?.[0]?.type === 'reload';

    if (isReload) {
      try {
        sessionStorage.removeItem('iconic_active_sections');
      } catch (e) {}
    } else {
      // Instant 0ms Paint from sessionStorage & SKIP the network call completely while navigating!
      try {
        const cached = sessionStorage.getItem('iconic_active_sections');
        if (cached) {
          const parsed = JSON.parse(cached);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setSections(parsed);
            setLoading(false);
            return; // <-- Pure session: SKIP network call!
          }
        }
      } catch (e) {}
    }

    async function loadSections() {
      try {
        setLoading(true);
        const res = await getActiveSections();
        const list = res?.data || res?.sections || (Array.isArray(res) ? res : []);
        if (Array.isArray(list) && list.length > 0) {
          setSections(list);
          try {
            sessionStorage.setItem('iconic_active_sections', JSON.stringify(list));
          } catch (e) {}
        }
      } catch (err) {
        console.error('Error loading dynamic sections:', err);
      } finally {
        setLoading(false);
      }
    }
    loadSections();
  }, []);

  if (loading || sections.length === 0) return null;

  return (
    <div className="space-y-16 pb-16 bg-[#08080a]">
      {sections.map((section) => (
        <section key={section.id || section._id} className="relative">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            {/* Section Header */}
            <div className="flex flex-col sm:flex-row sm:items-end justify-between mb-8 gap-4 border-b border-white/10 pb-4">
              <div>
                {section.badgeText && (
                  <span className="inline-block px-2.5 py-0.5 mb-2 text-[10px] font-black uppercase tracking-wider bg-white text-black rounded-sm">
                    {section.badgeText}
                  </span>
                )}
                <h2 className="font-sans font-black text-2xl sm:text-3xl text-white uppercase tracking-tight">
                  {section.title}
                </h2>
                {section.subtitle && (
                  <p className="text-xs text-gray-400 mt-1">{section.subtitle}</p>
                )}
              </div>

              <div className="flex items-center space-x-4">
                {section.countdownEndsAt && (
                  <div className="flex items-center space-x-1.5 text-xs text-yellow-400 font-mono font-bold bg-yellow-400/10 px-3 py-1.5 rounded-full border border-yellow-400/20">
                    <Clock className="w-3.5 h-3.5 animate-pulse" />
                    <span>Limited Time Drop</span>
                  </div>
                )}
                <Link
                  href="/shop"
                  className="inline-flex items-center space-x-1.5 text-xs font-bold uppercase tracking-wider text-gray-300 hover:text-white transition-colors"
                >
                  <span>Explore All</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>

            {/* Product Cards Grid (4 per row on desktop/tablet, 2 per row on mobile - no slider) */}
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 sm:gap-6">
              {(section.products || []).slice(0, Number(section.limit) || 8).map((product) => (
                <ProductCard
                  key={product.id || product._id}
                  product={product}
                  onAddToCart={onAddToCart}
                  onQuickView={onQuickView}
                />
              ))}
            </div>
          </div>
        </section>
      ))}
    </div>
  );
}

