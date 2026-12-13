'use client';

import { useState } from 'react';
import HeroSection from '../components/HeroSection';
import CategoryArches from '../components/CategoryArches';
import BestsellersSection from '../components/BestsellersSection';
import DynamicSections from '../components/DynamicSections';
import StorySection from '../components/StorySection';
import TrustBadges from '../components/TrustBadges';
import ShadowsDropSection from '../components/ShadowsDropSection';
import EditorialManifesto from '../components/EditorialManifesto';
import QuickViewModal from '../components/QuickViewModal';
import VideoModal from '../components/VideoModal';
import CategoryMarquee from '../components/home/CategoryMarquee';
import AllProductsSection from '../components/home/AllProductsSection';
import CraftShowcase from '../components/home/CraftShowcase';
import { useCart } from '@/context/CartContext';

export default function Home() {
  const { addToCart, openSearch } = useCart();
  const [isVideoOpen, setIsVideoOpen] = useState(false);
  const [quickViewProduct, setQuickViewProduct] = useState(null);

  return (
    <>
      {/* Main Hero Banner with Interactive Slider */}
      <HeroSection onShopClick={() => {}} />

      {/* Arched Category Dome Grid */}
      <CategoryArches onSelectCategory={() => openSearch()} />

      {/* Bestseller Products Section: OUR ICONS */}
      <BestsellersSection
        onAddToCart={addToCart}
        onQuickView={(product) => setQuickViewProduct(product)}
      />

      {/* Latest products, up to 4 × 5 */}
      <AllProductsSection
        onAddToCart={addToCart}
        onQuickView={(product) => setQuickViewProduct(product)}
      />

      {/* Category names band */}
      <CategoryMarquee />

      {/* Dynamic Homepage Sections configured from Admin, with the brand story
          campaign placed after the first one */}
      <DynamicSections
        onAddToCart={addToCart}
        onQuickView={(product) => setQuickViewProduct(product)}
        interlude={<StorySection onOpenVideo={() => setIsVideoOpen(true)} />}
      />

      {/* Scroll-driven 3D craft showcase: black full-sleeve tee */}
      <CraftShowcase />

      {/* Trust Badges Strip */}
      <TrustBadges />

      {/* New Drop Banner: SHADOWS DROP */}
      <ShadowsDropSection onExploreClick={() => openSearch()} />

      {/* Editorial Line-by-Line Philosophy Section */}
      <EditorialManifesto />

      {/* Modals */}
      <QuickViewModal
        product={quickViewProduct}
        onClose={() => setQuickViewProduct(null)}
        onAddToCart={addToCart}
      />

      <VideoModal
        isOpen={isVideoOpen}
        onClose={() => setIsVideoOpen(false)}
      />
    </>
  );
}
