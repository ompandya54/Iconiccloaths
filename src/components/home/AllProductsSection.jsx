'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { getProducts } from '@/app/api/productapi';
import SectionHeader from './SectionHeader';
import ProductGrid from './ProductGrid';

const MAX_PRODUCTS = 20; // 4 columns × 5 rows on desktop

/**
 * Latest products from the catalogue (default API sort), up to 20.
 * Shows however many exist; hides itself if the catalogue is empty or the request fails.
 */
export default function AllProductsSection({ onAddToCart, onQuickView }) {
  const [products, setProducts] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const res = await getProducts({ page: 1, limit: MAX_PRODUCTS });
        if (cancelled) return;
        const list = res?.data || res?.products || (Array.isArray(res) ? res : []);
        if (Array.isArray(list)) {
          setProducts(list.slice(0, MAX_PRODUCTS));
          setTotal(Number(res?.total) || list.length);
        }
      } catch (err) {
        console.error('Failed to load products for homepage:', err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    load();

    return () => {
      cancelled = true;
    };
  }, []);

  if (!loading && products.length === 0) return null;

  return (
    <section className="bg-[#0e0e11] py-20 sm:py-24">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <SectionHeader title="New in" href="/shop" linkLabel="Shop all" />

        <ProductGrid
          products={products}
          loading={loading}
          onAddToCart={onAddToCart}
          onQuickView={onQuickView}
          fillerImage="/images/cat_newarrivals.jpg"
          fillerTitle="New in"
        />

        {total > products.length && (
          <div className="mt-14 flex justify-center">
            <Link
              href="/shop"
              className="border border-[#e8e6e1]/40 px-8 py-4 text-sm font-semibold text-[#e8e6e1] transition-colors hover:bg-[#e8e6e1] hover:text-black focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              View all {total} pieces
            </Link>
          </div>
        )}
      </div>
    </section>
  );
}
