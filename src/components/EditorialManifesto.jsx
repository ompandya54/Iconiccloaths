'use client';

import React, { useRef } from 'react';
import { motion, useScroll, useSpring, useTransform } from 'framer-motion';

const MANIFESTO_LINES = [
  [
    { type: 'text', value: 'We craft' },
    { type: 'pill', src: '/images/prod_discipline.jpg', alt: 'Heavyweight Tee Detail' },
    { type: 'text', value: 'heavyweight tees for people' },
  ],
  [
    { type: 'text', value: 'who own the streets' },
    { type: 'pill', src: '/images/story_stairs_model.jpg', alt: 'Streetwear Silhouette' },
    { type: 'text', value: 'by day, by night' },
  ],
  [
    { type: 'text', value: 'and after dark. Fewer pieces,' },
    { type: 'pill', src: '/images/prod_fallenangel.jpg', alt: 'Atelier Print Craft' },
  ],
  [
    { type: 'text', value: 'cut to drape — built to last for years,' },
  ],
  [
    { type: 'text', value: 'not seasons.' },
  ],
];

// Flatten into sequential reveal tokens while keeping line boundaries for responsive layout
function buildLineTokens() {
  let cursor = 0;
  const lines = MANIFESTO_LINES.map((segments, lineIdx) => {
    const tokens = [];
    segments.forEach((seg) => {
      if (seg.type === 'text') {
        seg.value.split(' ').forEach((word) => {
          tokens.push({ type: 'word', value: word, order: cursor++, lineIdx });
        });
      } else {
        tokens.push({ ...seg, order: cursor++, lineIdx });
      }
    });
    return tokens;
  });
  return { lines, totalTokens: cursor };
}

const { lines: PARSED_LINES, totalTokens: TOTAL_TOKENS } = buildLineTokens();

function RevealWord({ word, progress, range }) {
  const opacity = useTransform(progress, range, [0, 1]);

  return (
    <span className="relative inline-block mr-[0.26em] last:mr-0">
      {/* Unrevealed muted layer */}
      <span className="text-white/[0.16] select-none">{word}</span>
      {/* Revealed pure white layer */}
      <motion.span
        style={{ opacity }}
        className="absolute inset-0 text-white"
        aria-hidden="true"
      >
        {word}
      </motion.span>
    </span>
  );
}

function RevealPill({ src, alt, progress, range }) {
  const opacity = useTransform(progress, range, [0.22, 1]);
  const scale = useTransform(progress, range, [0.86, 1]);

  return (
    <motion.span
      style={{ opacity, scale }}
      className="inline-flex align-middle relative h-[1.06em] w-[1.92em] rounded-full overflow-hidden mx-[0.22em] -translate-y-[0.06em] border border-white/20 bg-[#141418] shadow-[0_8px_28px_rgba(0,0,0,0.85)]"
    >
      <img
        src={src}
        alt={alt}
        className="w-full h-full object-cover grayscale contrast-125 brightness-90 hover:grayscale-0 hover:scale-110 transition-all duration-500"
      />
      <span className="absolute inset-0 bg-gradient-to-tr from-black/30 via-transparent to-white/10 pointer-events-none" />
    </motion.span>
  );
}

export default function EditorialManifesto() {
  const sectionRef = useRef(null);

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ['start 0.85', 'center 0.38'],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 110,
    damping: 24,
    restDelta: 0.001,
  });

  return (
    <section
      ref={sectionRef}
      className="relative py-20 sm:py-28 lg:py-36 bg-[#08080a] text-white overflow-hidden border-y border-white/[0.06]"
    >
      {/* Subtle center radial glow */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            'radial-gradient(ellipse 65% 55% at 50% 50%, rgba(255, 255, 255, 0.035) 0%, transparent 72%)',
        }}
      />

      <div className="relative z-10 max-w-5xl mx-auto px-5 sm:px-8 text-center">
        {/* Minimal Centered Eyebrow */}
        <p className="text-[10px] sm:text-[11px] font-mono font-bold tracking-[0.35em] text-neutral-500 uppercase mb-6 sm:mb-9">
          OUR PHILOSOPHY
        </p>

        {/* Line-by-line Kinetic Manifesto */}
        <h2 className="font-sans font-medium tracking-[-0.025em] text-[1.4rem] xs:text-[1.6rem] sm:text-[2.25rem] md:text-[2.7rem] lg:text-[3rem] leading-[1.42] sm:leading-[1.3] text-center">
          {PARSED_LINES.map((tokens, lineIndex) => {
            // Slight line stagger blended with sequential word progression
            const lineBase = (lineIndex / PARSED_LINES.length) * 0.15;

            return (
              <span key={lineIndex} className="block">
                {tokens.map((token) => {
                  const start = Math.min(0.84, lineBase + (token.order / TOTAL_TOKENS) * 0.72);
                  const end = Math.min(1, start + 0.12);

                  if (token.type === 'pill') {
                    return (
                      <RevealPill
                        key={`pill-${token.order}`}
                        src={token.src}
                        alt={token.alt}
                        progress={smoothProgress}
                        range={[start, end]}
                      />
                    );
                  }

                  return (
                    <RevealWord
                      key={`word-${token.order}`}
                      word={token.value}
                      progress={smoothProgress}
                      range={[start, end]}
                    />
                  );
                })}
              </span>
            );
          })}
        </h2>
      </div>
    </section>
  );
}
