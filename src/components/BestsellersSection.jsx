'use client';

import { useState, useEffect } from 'react';
import { getBestsellers } from '@/app/api/productapi';
import SectionHeader from '@/components/home/SectionHeader';
import ProductGrid from '@/components/home/ProductGrid';

export default function BestsellersSection({ onAddToCart, onQuickView }) {
  const [productsList, setProductsList] = useState([]);
  const [loading, setLoading] = useState(true);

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

  if (!loading && productsList.length === 0) return null;

  return (
    <section id="shop" className="pt-20 sm:pt-28 pb-20 sm:pb-24 bg-[#08080a] relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <SectionHeader title="Our icons" href="/shop" linkLabel="Shop all" />
        <ProductGrid
          products={productsList}
          loading={loading}
          onAddToCart={onAddToCart}
          onQuickView={onQuickView}
          fillerImage="/images/story_model.jpg"
          fillerTitle="Our icons"
        />
      </div>
    </section>
  );
}
