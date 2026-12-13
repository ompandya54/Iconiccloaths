'use client';

import { useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import CurtainReveal from '@/components/home/CurtainReveal';

const SHADOW_SLIDES = [
  {
    id: '01',
    subtitle: 'NEW COLLECTION',
    title: 'SHADOWS',
    hollowTitle: 'DROP™',
    bgImage: '/images/cat_newarrivals.jpg',
    detailCards: [
      {
        image: '/images/cat_collections.jpg',
        alt: 'Model in sunglasses sitting on stairs'
      },
      {
        image: '/images/cat_essentials.jpg',
        alt: 'Iconic stitched fabric tag detail'
      }
    ]
  },
  {
    id: '02',
    subtitle: 'NIGHT DIVISION',
    title: 'DARK',
    hollowTitle: 'ARCHIVE™',
    bgImage: '/images/hero_bg_1.jpg',
    detailCards: [
      {
        image: '/images/cat_graphic.jpg',
        alt: 'Gothic print detail'
      },
      {
        image: '/images/cat_oversized.jpg',
        alt: 'Chaos back graphic print'
      }
    ]
  },
  {
    id: '03',
    subtitle: 'LIMITED EDITION',
    title: 'GHOST',
    hollowTitle: 'EDITION™',
    bgImage: '/images/story_stairs_model.jpg',
    detailCards: [
      {
        image: '/images/prod_minimal.jpg',
        alt: 'Minimal logo tee flatlay'
      },
      {
        image: '/images/prod_discipline.jpg',
        alt: 'Discipline print detail'
      }
    ]
  }
];

export default function ShadowsDropSection({ onExploreClick }) {
  const [activeIdx, setActiveIdx] = useState(0);
  const reduceMotion = useReducedMotion();

  const prevSlide = () => {
    setActiveIdx((prev) => (prev === 0 ? SHADOW_SLIDES.length - 1 : prev - 1));
  };

  const nextSlide = () => {
    setActiveIdx((prev) => (prev + 1) % SHADOW_SLIDES.length);
  };

  const current = SHADOW_SLIDES[activeIdx];
  const fade = reduceMotion
    ? { initial: false, animate: { opacity: 1 }, exit: { opacity: 0 }, transition: { duration: 0 } }
    : {
        initial: { opacity: 0, scale: 1.04 },
        animate: { opacity: 1, scale: 1 },
        exit: { opacity: 0 },
        transition: { duration: 0.9, ease: [0.22, 1, 0.36, 1] },
      };

  const navBtn =
    'flex h-11 w-11 items-center justify-center border border-[#e8e6e1]/25 text-[#e8e6e1] transition-colors hover:bg-[#e8e6e1] hover:text-black focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white';

  return (
    <section className="bg-[#08080a] py-20 sm:py-28" aria-roledescription="carousel" aria-label="Campaigns">
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid gap-4 lg:grid-cols-12 lg:gap-6 items-end">
          {/* Main campaign image */}
          <CurtainReveal className="lg:col-span-8">
            <div className="relative aspect-[4/5] sm:aspect-[16/11] lg:aspect-[16/10] overflow-hidden bg-[#111114]">
              <AnimatePresence initial={false}>
                <motion.img
                  key={current.id}
                  src={current.bgImage}
                  alt={current.title}
                  loading="lazy"
                  className="absolute inset-0 h-full w-full object-cover brightness-[0.6]"
                  {...fade}
                />
              </AnimatePresence>
              <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/10 to-transparent sm:bg-gradient-to-r sm:from-black/80 sm:via-black/25" />

              <div className="absolute inset-0 flex flex-col justify-end p-6 sm:p-10 lg:p-14">
                <p className="text-sm font-semibold text-[#b5b7c0] capitalize mb-3">
                  {current.subtitle.toLowerCase()}
                </p>
                <h2
                  key={current.id}
                  className="font-sans font-black uppercase tracking-[-0.04em] leading-[0.85] text-[#e8e6e1] text-[15vw] sm:text-7xl lg:text-[7.5rem]"
                >
                  {current.title}
                  <br />
                  <span className="text-transparent" style={{ WebkitTextStroke: '1.5px rgba(232,230,225,0.55)' }}>
                    {current.hollowTitle}
                  </span>
                </h2>

                <div className="mt-8 flex flex-wrap items-center gap-x-8 gap-y-5">
                  <button
                    type="button"
                    onClick={onExploreClick}
                    className="bg-[#e8e6e1] text-black px-7 py-4 text-sm font-semibold transition-colors hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                  >
                    Explore collection
                  </button>

                  <div className="flex items-center gap-2">
                    <button type="button" onClick={prevSlide} aria-label="Previous campaign" className={navBtn}>
                      <ChevronLeft className="h-4 w-4" />
                    </button>
                    <button type="button" onClick={nextSlide} aria-label="Next campaign" className={navBtn}>
                      <ChevronRight className="h-4 w-4" />
                    </button>
                    <p className="ml-3 text-sm tabular-nums text-[#b5b7c0]" aria-live="polite">
                      <span className="text-[#e8e6e1] font-semibold">{current.id}</span> / {String(SHADOW_SLIDES.length).padStart(2, '0')}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </CurtainReveal>

          {/* Detail filmstrip, offset lower than the main image for an editorial stagger */}
          <div className="lg:col-span-4 grid grid-cols-2 gap-4 lg:gap-6 lg:translate-y-16">
            {current.detailCards.map((card, i) => (
              <CurtainReveal key={i} stagger={0.15 + i * 0.15}>
                <div className={`relative aspect-[3/4] overflow-hidden bg-[#111114] ${i === 1 ? 'lg:mt-24' : ''}`}>
                  <AnimatePresence initial={false}>
                    <motion.img
                      key={card.image}
                      src={card.image}
                      alt={card.alt}
                      loading="lazy"
                      className="absolute inset-0 h-full w-full object-cover"
                      {...fade}
                    />
                  </AnimatePresence>
                </div>
              </CurtainReveal>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
