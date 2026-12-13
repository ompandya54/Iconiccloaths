'use client';

import Link from 'next/link';
import ProductCard from '@/components/ProductCard';
import CurtainReveal from './CurtainReveal';

// Static class maps so Tailwind can see every class at build time.
const DESKTOP_SPAN = { 1: 'md:col-span-1', 2: 'md:col-span-2', 3: 'md:col-span-3' };

/**
 * Four-up product row (two-up on mobile). Each card enters with a curtain wipe,
 * staggered left to right. When a collection has fewer than four products, the
 * leftover columns become one editorial panel instead of empty slots.
 */
export default function ProductGrid({
  products = [],
  loading = false,
  onAddToCart,
  onQuickView,
  fillerImage = '/images/story_model.jpg',
  fillerTitle,
  fillerHref = '/shop',
}) {
  if (loading && products.length === 0) {
    return (
      <div className="grid grid-cols-2 md:grid-cols-4 gap-x-3 gap-y-10 sm:gap-x-5" aria-busy="true">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="animate-pulse">
            <div className="aspect-[3/4] bg-[#111114] mb-3" />
            <div className="h-3 bg-[#1a1a1f] w-3/4 mb-2" />
            <div className="h-3 bg-[#1a1a1f] w-1/3" />
          </div>
        ))}
      </div>
    );
  }

  if (products.length === 0) return null;

  const missing = products.length < 4 ? 4 - products.length : 0;
  // On the 2-column mobile grid, the panel either completes the last row or takes a full row.
  const mobileSpan = products.length % 2 === 1 ? 'col-span-1' : 'col-span-2';

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-x-3 gap-y-10 sm:gap-x-5">
      {products.map((product, i) => (
        <CurtainReveal
          key={product.id || product._id || i}
          stagger={(i % 4) * 0.13}
          className="h-full"
        >
          <ProductCard product={product} onAddToCart={onAddToCart} onQuickView={onQuickView} />
        </CurtainReveal>
      ))}

      {missing > 0 && (
        <CurtainReveal
          stagger={products.length * 0.13}
          className={`${mobileSpan} ${DESKTOP_SPAN[missing]} h-full`}
        >
          <Link
            href={fillerHref}
            className={`group relative flex h-full flex-col justify-end overflow-hidden bg-[#111114] p-5 sm:p-7 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
              mobileSpan === 'col-span-2' ? 'aspect-[4/3] md:aspect-auto' : 'min-h-[260px]'
            }`}
          >
            <img
              src={fillerImage}
              alt=""
              loading="lazy"
              className="absolute inset-0 h-full w-full object-cover brightness-[0.55] transition-transform duration-[1.4s] ease-out group-hover:scale-[1.04]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/20 to-transparent" />
            <div className="relative">
              {fillerTitle && missing > 1 && (
                <p className="font-sans font-black uppercase text-[#e8e6e1] tracking-[-0.03em] leading-[0.9] text-3xl sm:text-4xl lg:text-5xl max-w-[12ch] mb-4">
                  {fillerTitle}
                </p>
              )}
              <span className="inline-flex text-sm font-semibold text-[#e8e6e1] border-b border-[#e8e6e1]/50 group-hover:border-[#e8e6e1] pb-0.5 transition-colors">
                Shop all
              </span>
            </div>
          </Link>
        </CurtainReveal>
      )}
    </div>
  );
}
