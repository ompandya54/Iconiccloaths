'use client';

import { useState, useEffect, Fragment } from 'react';
import { getActiveSections } from '@/app/api/adminapi';
import SectionHeader from '@/components/home/SectionHeader';
import ProductGrid from '@/components/home/ProductGrid';
import CurtainReveal from '@/components/home/CurtainReveal';

// Brand photography used for the editorial panel when an admin section has no bannerImage.
const FALLBACK_IMAGES = [
  '/images/cat_graphic.jpg',
  '/images/cat_essentials.jpg',
  '/images/cat_collections.jpg',
  '/images/cat_oversized.jpg',
];

function toHttps(src) {
  return typeof src === 'string' ? src.replace(/^http:\/\//i, 'https://') : src;
}

/**
 * Homepage sections configured from Admin → Sections.
 * `interlude` (optional) is rendered after the first section, so an editorial
 * moment can break up consecutive product rows.
 */
export default function DynamicSections({ onAddToCart, onQuickView, interlude = null }) {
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

  const visible = sections.filter((s) => Array.isArray(s.products) && s.products.length > 0);

  if (loading || visible.length === 0) return interlude;

  return (
    <>
      {visible.map((section, idx) => {
        const products = section.products.slice(0, Number(section.limit) || 8);
        const banner = section.bannerImage ? toHttps(section.bannerImage) : null;
        // Alternate between ink and charcoal bands so consecutive rows read as separate chapters.
        const band = idx % 2 === 0 ? 'bg-[#08080a]' : 'bg-[#0e0e11]';

        return (
          <Fragment key={section.id || section._id || idx}>
            <section className={`${band} py-20 sm:py-24`}>
              <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <SectionHeader
                  title={section.title}
                  subtitle={section.subtitle}
                  badgeText={section.badgeText}
                  countdownEndsAt={section.countdownEndsAt}
                  href="/shop"
                  linkLabel="Shop all"
                />

                {/* Campaign banner, only when the admin has set one and the row is already full */}
                {banner && products.length >= 4 && (
                  <CurtainReveal className="mb-8 sm:mb-10">
                    <div className="relative aspect-[4/3] sm:aspect-[21/9] overflow-hidden bg-[#111114]">
                      <img
                        src={banner}
                        alt={section.title}
                        loading="lazy"
                        className="absolute inset-0 h-full w-full object-cover"
                      />
                    </div>
                  </CurtainReveal>
                )}

                <ProductGrid
                  products={products}
                  onAddToCart={onAddToCart}
                  onQuickView={onQuickView}
                  fillerImage={banner || FALLBACK_IMAGES[idx % FALLBACK_IMAGES.length]}
                  fillerTitle={section.title}
                />
              </div>
            </section>
            {idx === 0 && interlude}
          </Fragment>
        );
      })}
    </>
  );
}
