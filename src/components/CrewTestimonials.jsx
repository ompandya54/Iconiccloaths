'use client';

import React, { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';

const CREW_REVIEWS = [
  {
    id: 'rev-1',
    quote:
      '“The tee I didn’t take off all season — heavyweight drape without the bulk, and the print still looks razor sharp.”',
    author: 'AARAV M.',
    city: 'MUMBAI',
    meta: 'VERIFIED BUYER • DISCIPLINE HEAVY TEE',
    avatar: '/images/story_model.jpg',
  },
  {
    id: 'rev-2',
    quote:
      '“Drop shoulders sit just right over cargos. Thick collar rib that actually holds its shape after washes.”',
    author: 'KABIR S.',
    city: 'DELHI',
    meta: 'VERIFIED BUYER • FALLEN ANGEL TEE',
    avatar: '/images/prod_discipline.jpg',
  },
  {
    id: 'rev-3',
    quote:
      '“260 GSM French terry feels unreal in hand. Bio-wash softness with real streetwear structure.”',
    author: 'REYA K.',
    city: 'BENGALURU',
    meta: 'VERIFIED BUYER • METAMORPHOSIS TEE',
    avatar: '/images/story_stairs_model.jpg',
  },
  {
    id: 'rev-4',
    quote:
      '“Wore it daily for a month straight. Zero fade, zero shrinkage — already ordered two more.”',
    author: 'DEV T.',
    city: 'PUNE',
    meta: 'VERIFIED BUYER • LOST IN TOKYO TEE',
    avatar: '/images/prod_lostintime.jpg',
  },
];

export default function CrewTestimonials() {
  const [featuredIndex, setFeaturedIndex] = useState(0);

  const featured = CREW_REVIEWS[featuredIndex];
  const secondaryCards = CREW_REVIEWS.map((item, idx) => ({ item, idx })).filter(
    ({ idx }) => idx !== featuredIndex
  );

  return (
    <section className="relative py-20 sm:py-28 bg-[#08080a] text-white overflow-hidden border-y border-white/[0.06]">
      {/* Subtle center ambient spotlight */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse 65% 50% at 50% 35%, rgba(255, 255, 255, 0.035) 0%, transparent 72%)',
        }}
      />

      <div className="relative z-10 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* ================= FEATURED QUOTE SPOTLIGHT ================= */}
        <div className="text-center max-w-3xl mx-auto">
          <p className="text-[10px] font-mono font-bold tracking-[0.34em] text-neutral-500 uppercase mb-6 sm:mb-8">
            WHAT THE CREW SAYS
          </p>

          <AnimatePresence mode="wait">
            <motion.div
              key={featured.id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.35, ease: 'easeOut' }}
              className="space-y-6 sm:space-y-7"
            >
              <blockquote className="font-sans font-medium tracking-[-0.025em] text-xl sm:text-3xl md:text-[2.2rem] leading-[1.35] sm:leading-[1.28] text-white">
                {featured.quote}
              </blockquote>

              {/* Author Meta Row */}
              <div className="inline-flex items-center gap-3 text-left">
                <div className="w-9 h-9 rounded-full overflow-hidden border border-white/20 bg-[#141418] flex-shrink-0">
                  <img
                    src={featured.avatar}
                    alt={featured.author}
                    className="w-full h-full object-cover grayscale contrast-115"
                  />
                </div>
                <div>
                  <p className="text-[10px] font-mono font-bold tracking-[0.2em] text-white uppercase leading-tight">
                    {featured.author} — {featured.city}
                  </p>
                  <p className="text-[9.5px] font-mono tracking-[0.16em] text-neutral-400 uppercase mt-0.5">
                    {featured.meta}
                  </p>
                </div>
              </div>
            </motion.div>
          </AnimatePresence>
        </div>

        {/* ================= 3 SUPPORTING REVIEW CARDS ================= */}
        <div className="mt-12 sm:mt-14 grid grid-cols-1 md:grid-cols-3 gap-4 sm:gap-5">
          {secondaryCards.map(({ item, idx }) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setFeaturedIndex(idx)}
              className="text-left bg-[#0e0e13] hover:bg-[#14141b] border border-white/10 hover:border-white/30 p-5 sm:p-6 flex flex-col justify-between gap-5 transition-all duration-300 shadow-[0_12px_32px_rgba(0,0,0,0.5)] cursor-pointer group"
            >
              <p className="text-xs sm:text-[13px] text-neutral-200 leading-relaxed font-normal">
                {item.quote}
              </p>

              <div className="flex items-center gap-2.5">
                <div className="w-6 h-6 rounded-full overflow-hidden border border-white/20 bg-[#141418] flex-shrink-0">
                  <img
                    src={item.avatar}
                    alt={item.author}
                    className="w-full h-full object-cover grayscale contrast-115 group-hover:scale-110 transition-transform duration-300"
                  />
                </div>
                <span className="text-[9.5px] font-mono font-semibold tracking-[0.18em] text-neutral-400 group-hover:text-white uppercase transition-colors">
                  {item.author} — {item.city}
                </span>
              </div>
            </button>
          ))}
        </div>
      </div>
    </section>
  );
}
