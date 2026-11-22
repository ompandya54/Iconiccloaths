'use client';

import { useState } from 'react';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Play,
  ArrowRight,
  ArrowUpRight,
  Sparkles,
  Shield,
  Maximize2,
  Layers,
  CheckCircle2,
  ChevronRight,
  Compass,
  Scissors,
  Flame,
} from 'lucide-react';
import VideoModal from '@/components/VideoModal';

// Animation variants
const fadeInUp = {
  hidden: { opacity: 0, y: 30 },
  visible: (custom = 0) => ({
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.8,
      ease: [0.16, 1, 0.3, 1],
      delay: custom * 0.1,
    },
  }),
};

const staggerContainer = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.12,
      delayChildren: 0.1,
    },
  },
};

const PILLARS = [
  {
    id: '01',
    title: '240+ GSM Heavyweight Armor',
    tag: 'CUSTOM MILLED TEXTILE',
    icon: Layers,
    description:
      'We use custom-milled 100% long-staple combed cotton and dense French Terry. Pre-shrunk and tightly spun so your silhouette stays boxy, structured, and immaculate through hundreds of wears.',
    specs: ['240-280 GSM Standard', 'Ring-Spun Long-Staple', 'Pre-Shrunk & Non-Pilling'],
  },
  {
    id: '02',
    title: 'Architectural Boxy Cut',
    tag: 'PROPORTION ENGINEERING',
    icon: Maximize2,
    description:
      'Engineered drop-shoulders, extended chest widths, and a refined cropped hemline. Designed mathematically to sit naturally with room to breathe, creating a commanding streetwear presence without looking sloppy.',
    specs: ['Exaggerated Drop Shoulder', 'Structured Ribbed Collar', 'Cropped Waistband Finish'],
  },
  {
    id: '03',
    title: 'Artisanal Tactile Finish',
    tag: 'PATINA & HIGH-DENSITY',
    icon: Sparkles,
    description:
      'From 3D tactile puff printing and crack-resistant plastisol to hand-finished mineral enzyme washes. Every piece is treated as wearable sculpture that develops rich, individual character over time.',
    specs: ['High-Density 3D Puff Print', 'Enzyme Stone Mineral Wash', 'Double-Needle Topstitching'],
  },
  {
    id: '04',
    title: 'The Vault Principle',
    tag: 'LIMITED DROP CAPSULES',
    icon: Flame,
    description:
      'We reject mass-market overproduction and seasonal landfill cycles. Every release is produced in finite numbered batches. Once a drop sells out, it is archived into our vault forever.',
    specs: ['Single-Run Production', 'Zero Overstock Waste', 'Numbered Capsule Editions'],
  },
];

const ATELIER_STEPS = [
  {
    step: '01',
    title: 'Raw Yarn Selection & Custom Milling',
    subtitle: 'THE FOUNDATION',
    description:
      'We begin with raw, 100% organic combed ring-spun cotton. The fibers are combed to remove impurities and short fibers, then tightly looped into our signature heavyweight 240+ GSM French Terry weave that guarantees zero sagging.',
    metric: '240 GSM',
    metricLabel: 'Base Weight',
    image: '/images/cat_oversized.jpg',
  },
  {
    step: '02',
    title: 'Geometric Pattern Engineering',
    subtitle: 'THE SILHOUETTE',
    description:
      'Over 14 physical prototypes were drafted to engineer our signature drop-shoulder cut. The shoulder seams are shifted forward by 2.5cm to drape seamlessly over trapezius muscles without bunching under the armpits.',
    metric: '14 Iterations',
    metricLabel: 'Per Cut Development',
    image: '/images/hero_bg_1.jpg',
  },
  {
    step: '03',
    title: 'Artisanal Pigment & Mineral Wash',
    subtitle: 'THE PATINA',
    description:
      'Each garment undergoes an intensive multi-stage enzyme mineral washing process. This breaks in the cotton fibers for supreme softness while leaving subtle highs and lows along the ribbed seams for an authentic lived-in vintage hue.',
    metric: '100% Unique',
    metricLabel: 'Wash Variation',
    image: '/images/story_stairs_model.jpg',
  },
  {
    step: '04',
    title: 'Hand Inspection & Vault Archival',
    subtitle: 'THE CERTIFICATION',
    description:
      'Before packaging, every individual piece is hand-measured, inspected for seam tension, and stamped with our atelier authenticity mark. Packaged in custom matte black archival unboxing sleeves.',
    metric: 'Sub-mm',
    metricLabel: 'Tension Tolerance',
    image: '/images/story_model.jpg',
  },
];

const METRICS = [
  { value: '240+', label: 'GSM HEAVYWEIGHT', detail: 'Dense combed French Terry that holds structure permanently.' },
  { value: '100%', label: 'COMBED COTTON', detail: 'Zero synthetics. Pure, breathable, heavyweight organic cotton.' },
  { value: '14', label: 'PROTOTYPES PER CUT', detail: 'Months of architectural pattern drafting before any release.' },
  { value: '0', label: 'DEADSTOCK WASTE', detail: 'Limited batch drops only. What is created is what is worn.' },
];

export default function AboutClient() {
  const [isVideoOpen, setIsVideoOpen] = useState(false);
  const [activeStep, setActiveStep] = useState(0);

  return (
    <div className="bg-[#08080a] text-white min-h-screen selection:bg-white selection:text-black overflow-hidden">
      {/* Background Ambient Glows */}
      <div className="fixed inset-0 pointer-events-none z-0">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[900px] h-[550px] bg-gradient-to-b from-white/[0.04] via-transparent to-transparent blur-3xl" />
        <div className="absolute top-[40%] -left-48 w-96 h-96 bg-amber-500/[0.02] blur-3xl rounded-full" />
        <div className="absolute top-[75%] -right-48 w-96 h-96 bg-white/[0.02] blur-3xl rounded-full" />
      </div>

      <div className="relative z-10">
        {/* ============================================================== */}
        {/* 1. HERO SECTION: THE MANIFESTO DROP                           */}
        {/* ============================================================== */}
        <section className="relative pt-32 sm:pt-40 pb-20 sm:pb-28 border-b border-white/10">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <motion.div
              initial="hidden"
              animate="visible"
              variants={staggerContainer}
              className="max-w-4xl"
            >
              {/* Main Headline */}
              <motion.h1
                variants={fadeInUp}
                custom={1}
                className="font-display font-extrabold text-4xl sm:text-6xl md:text-7xl lg:text-8xl uppercase tracking-tighter leading-[0.95] text-white mb-8"
              >
                WE DON&apos;T FOLLOW <br />
                <span className="text-transparent bg-clip-text bg-gradient-to-r from-white via-neutral-200 to-neutral-500">
                  THE STREET.
                </span>
                <br />
                WE DEFINE <br />
                <span className="italic font-light text-neutral-400">THE SHADOWS.</span>
              </motion.h1>

              {/* Lead Subtitle */}
              <motion.p
                variants={fadeInUp}
                custom={2}
                className="text-base sm:text-xl text-neutral-400 font-light leading-relaxed max-w-2xl mb-10"
              >
                Born out of rebellion against disposable fast-fashion culture.
                ICONIC engineers heavyweight 240+ GSM silhouettes with architectural proportions,
                uncompromising durability, and brutalist minimalism.
              </motion.p>

              {/* Action Buttons */}
              <motion.div
                variants={fadeInUp}
                custom={3}
                className="flex flex-wrap items-center gap-4 pt-2"
              >
                <Link
                  href="/shop"
                  className="group relative inline-flex items-center space-x-3 bg-white text-black px-8 py-4 text-xs font-bold uppercase tracking-widest hover:bg-neutral-200 transition-all duration-300 shadow-xl shadow-white/5"
                >
                  <span>EXPLORE THE VAULT</span>
                  <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                </Link>

                <button
                  type="button"
                  onClick={() => setIsVideoOpen(true)}
                  className="group inline-flex items-center space-x-3 bg-white/5 hover:bg-white/10 text-white border border-white/15 px-7 py-4 text-xs font-bold uppercase tracking-widest transition-all duration-300 backdrop-blur-md"
                >
                  <div className="w-6 h-6 rounded-full bg-white/10 flex items-center justify-center group-hover:bg-white group-hover:text-black transition-colors">
                    <Play className="w-3 h-3 fill-current ml-0.5" />
                  </div>
                  <span>WATCH ATELIER FILM</span>
                </button>
              </motion.div>
            </motion.div>
          </div>

          {/* Luxury Marquee Ticker */}
          <div className="mt-20 border-y border-white/10 bg-black/40 backdrop-blur-md py-4 overflow-hidden relative">
            <div className="flex space-x-8 whitespace-nowrap animate-marquee">
              {[1, 2, 3].map((rep) => (
                <div key={rep} className="flex items-center space-x-8 text-xs font-mono tracking-[0.25em] text-neutral-400 uppercase">
                  <span>// 240+ GSM FRENCH TERRY</span>
                  <span className="text-white/30">•</span>
                  <span>ARCHITECTURAL BOXY SILHOUETTE</span>
                  <span className="text-white/30">•</span>
                  <span>100% COMBED RING-SPUN COTTON</span>
                  <span className="text-white/30">•</span>
                  <span>ZERO DEADSTOCK PHILOSOPHY</span>
                  <span className="text-white/30">•</span>
                  <span>ARTISANAL STONE WASH FINISH</span>
                  <span className="text-white/30">•</span>
                  <span>LIMITED PRODUCTION RUNS</span>
                  <span className="text-white/30">•</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* ============================================================== */}
        {/* 2. THE GENESIS: WHY WE CREATED ICONIC                         */}
        {/* ============================================================== */}
        <section id="story" className="py-24 sm:py-32 border-b border-white/10 bg-[#0a0a0d]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">

              {/* Left Column: Visual Artwork Frame */}
              <motion.div
                initial={{ opacity: 0, x: -30 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, margin: '-50px' }}
                transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
                className="lg:col-span-5 relative"
              >
                <div className="relative aspect-[3/4] w-full border border-white/20 bg-neutral-900 overflow-hidden group">
                  <img
                    src="/images/story_stairs_model.jpg"
                    alt="ICONIC Streetwear Model"
                    className="w-full h-full object-cover filter brightness-[0.85] contrast-110 group-hover:scale-105 transition-transform duration-700"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black via-black/20 to-transparent" />

                  {/* Corner Accent Brackets */}
                  <span className="absolute top-3 left-3 text-white/60 font-mono text-xs">+</span>
                  <span className="absolute top-3 right-3 text-white/60 font-mono text-xs">+</span>
                  <span className="absolute bottom-3 left-3 text-white/60 font-mono text-xs">+</span>
                  <span className="absolute bottom-3 right-3 text-white/60 font-mono text-xs">+</span>

                  {/* Floating Coordinates & Specs Overlay */}
                  <div className="absolute bottom-6 left-6 right-6 space-y-2">
                    <div className="inline-block px-2.5 py-1 bg-black/80 backdrop-blur-md border border-white/15 text-[10px] font-mono uppercase tracking-widest text-neutral-300">
                      ORIGIN ARCHIVE // REF. 026
                    </div>
                    <p className="text-sm font-bold uppercase tracking-wider text-white">
                      The Heavyweight Drop Silhouette
                    </p>
                    <p className="text-xs text-neutral-400 font-mono">
                      23.0225° N, 72.5714° E • GUJARAT ATELIER
                    </p>
                  </div>
                </div>

                {/* Offset Decorative Accent Frame */}
                <div className="absolute -bottom-4 -right-4 -z-10 w-full h-full border border-white/10 hidden sm:block" />
              </motion.div>

              {/* Right Column: Narrative */}
              <motion.div
                initial={{ opacity: 0, x: 30 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={{ once: true, margin: '-50px' }}
                transition={{ duration: 0.8, ease: [0.16, 1, 0.3, 1] }}
                className="lg:col-span-7 space-y-8"
              >
                <div>
                  <span className="text-xs font-mono uppercase tracking-[0.25em] text-neutral-400 block mb-3">
                    01 // THE GENESIS
                  </span>
                  <h2 className="font-display font-extrabold text-3xl sm:text-4xl md:text-5xl uppercase tracking-tight text-white leading-tight">
                    THE DISPOSABLE FASHION ERA ENDS HERE.
                  </h2>
                </div>

                <div className="space-y-5 text-sm sm:text-base text-neutral-300 font-light leading-relaxed">
                  <p>
                    Modern retail has compromised on everything that made fashion meaningful.
                    Fabrics became paper-thin at 140 GSM, synthetic polyester blends took over, and silhouettes
                    lost their structural backbone after three cold cycles.
                  </p>
                  <p>
                    We created <strong className="text-white font-medium">ICONIC</strong> out of visceral frustration.
                    We wanted garments with weight. Clothes that drop with gravity, feel like protective armor,
                    and command attention in any space without relying on obnoxious logos.
                  </p>
                  <p>
                    Before our first public drop, we spent over 14 months testing yarn twists, rib collar elasticity,
                    and wash treatments with generational textile mills. The result is clothing engineered to be
                    worn daily, washed without anxiety, and passed down as heirloom streetwear.
                  </p>
                </div>

                {/* Quote Callout */}
                <div className="p-6 border-l-2 border-white bg-white/[0.03] space-y-2">
                  <p className="text-sm sm:text-base italic font-serif text-white/90">
                    &ldquo;If a piece doesn&apos;t make you stand taller the second you pull it over your head, it never leaves our cutting table.&rdquo;
                  </p>
                  <p className="text-xs font-mono uppercase tracking-widest text-neutral-400">
                    — OM PANDYA, FOUNDER & CREATIVE DIRECTOR
                  </p>
                </div>

                <div className="pt-2 flex items-center space-x-6 text-xs font-mono uppercase tracking-widest text-neutral-400">
                  <span className="flex items-center space-x-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    <span>Zero Synthetics</span>
                  </span>
                  <span className="flex items-center space-x-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    <span>Hand-Distressed</span>
                  </span>
                  <span className="flex items-center space-x-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    <span>Pre-Shrunk</span>
                  </span>
                </div>
              </motion.div>

            </div>
          </div>
        </section>

        {/* ============================================================== */}
        {/* 3. FOUR CORE PILLARS (SPECIFICATIONS GRID)                    */}
        {/* ============================================================== */}
        <section id="craft" className="py-24 sm:py-32 border-b border-white/10 bg-[#08080a] relative">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

            {/* Header */}
            <div className="flex flex-col md:flex-row md:items-end justify-between mb-16 gap-6">
              <div>
                <span className="text-xs font-mono uppercase tracking-[0.25em] text-neutral-400 block mb-3">
                  02 // THE FOUNDATION
                </span>
                <h2 className="font-display font-extrabold text-3xl sm:text-5xl uppercase tracking-tight text-white leading-none">
                  OBSESSIVE ARCHITECTURE.
                </h2>
              </div>
              <p className="text-xs sm:text-sm text-neutral-400 max-w-md">
                Every thread, proportion, and finish is calculated. Here is the anatomical DNA of an ICONIC garment.
              </p>
            </div>

            {/* 4 Cards Grid */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8">
              {PILLARS.map((pillar, idx) => {
                const IconComponent = pillar.icon;
                return (
                  <motion.div
                    key={pillar.id}
                    initial={{ opacity: 0, y: 30 }}
                    whileInView={{ opacity: 1, y: 0 }}
                    viewport={{ once: true, margin: '-40px' }}
                    transition={{ duration: 0.6, delay: idx * 0.1 }}
                    className="group relative p-8 sm:p-10 bg-[#0e0e13] border border-white/10 hover:border-white/30 transition-all duration-300 flex flex-col justify-between"
                  >
                    {/* Hover Glow Background */}
                    <div className="absolute inset-0 bg-gradient-to-br from-white/[0.04] to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-500 pointer-events-none" />

                    <div>
                      {/* Card Top Strip */}
                      <div className="flex items-center justify-between pb-6 border-b border-white/10 mb-6">
                        <span className="text-xs font-mono uppercase tracking-widest text-neutral-500">
                          {pillar.tag}
                        </span>
                        <span className="text-lg font-mono font-bold text-white/40 group-hover:text-white transition-colors">
                          {pillar.id}
                        </span>
                      </div>

                      {/* Icon & Title */}
                      <div className="flex items-center space-x-3 mb-4">
                        <div className="w-10 h-10 rounded-none bg-white/5 border border-white/10 flex items-center justify-center text-white group-hover:bg-white group-hover:text-black transition-colors">
                          <IconComponent className="w-5 h-5" />
                        </div>
                        <h3 className="font-display font-bold text-xl sm:text-2xl text-white uppercase tracking-tight">
                          {pillar.title}
                        </h3>
                      </div>

                      {/* Description */}
                      <p className="text-sm text-neutral-400 font-light leading-relaxed mb-8">
                        {pillar.description}
                      </p>
                    </div>

                    {/* Spec Tags */}
                    <div className="pt-6 border-t border-white/10 flex flex-wrap gap-2">
                      {pillar.specs.map((spec) => (
                        <span
                          key={spec}
                          className="px-2.5 py-1 text-[11px] font-mono text-neutral-300 bg-white/5 border border-white/10"
                        >
                          {spec}
                        </span>
                      ))}
                    </div>
                  </motion.div>
                );
              })}
            </div>

          </div>
        </section>

        {/* ============================================================== */}
        {/* 4. THE ATELIER PROCESS (INTERACTIVE STAGE EXPLORER)            */}
        {/* ============================================================== */}
        <section className="py-24 sm:py-32 border-b border-white/10 bg-[#0b0b0f]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">

            <div className="text-center max-w-3xl mx-auto mb-16">
              <span className="text-xs font-mono uppercase tracking-[0.25em] text-neutral-400 block mb-3">
                03 // THE ATELIER WORKFLOW
              </span>
              <h2 className="font-display font-extrabold text-3xl sm:text-5xl uppercase tracking-tight text-white mb-4">
                FROM RAW THREAD TO OBSESSION
              </h2>
              <p className="text-neutral-400 text-sm max-w-xl mx-auto">
                Discover the 4-phase transformation every single silhouette undergoes before it arrives at your doorstep.
              </p>
            </div>

            {/* Stage Selector Tabs */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 mb-10">
              {ATELIER_STEPS.map((s, idx) => (
                <button
                  key={s.step}
                  onClick={() => setActiveStep(idx)}
                  className={`text-left p-4 sm:p-5 border transition-all duration-300 relative ${activeStep === idx
                      ? 'border-white bg-white/10 text-white'
                      : 'border-white/10 bg-white/[0.02] text-neutral-400 hover:border-white/30 hover:text-white'
                    }`}
                >
                  {activeStep === idx && (
                    <motion.div
                      layoutId="activeTabIndicator"
                      className="absolute top-0 left-0 right-0 h-1 bg-white"
                    />
                  )}
                  <span className="text-xs font-mono text-neutral-500 block mb-1">
                    PHASE {s.step}
                  </span>
                  <p className="font-bold text-xs sm:text-sm uppercase tracking-wider text-white truncate">
                    {s.subtitle}
                  </p>
                </button>
              ))}
            </div>

            {/* Active Stage Detail Card */}
            <AnimatePresence mode="wait">
              <motion.div
                key={activeStep}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -20 }}
                transition={{ duration: 0.4 }}
                className="grid grid-cols-1 lg:grid-cols-12 border border-white/20 bg-[#08080a] overflow-hidden"
              >
                {/* Left Content */}
                <div className="lg:col-span-7 p-8 sm:p-12 lg:p-16 flex flex-col justify-between space-y-8">
                  <div className="space-y-4">
                    <div className="inline-flex items-center space-x-2 text-xs font-mono uppercase tracking-widest text-neutral-400">
                      <span>PHASE {ATELIER_STEPS[activeStep].step}</span>
                      <span>/</span>
                      <span className="text-white">{ATELIER_STEPS[activeStep].subtitle}</span>
                    </div>

                    <h3 className="font-display font-bold text-2xl sm:text-4xl uppercase tracking-tight text-white">
                      {ATELIER_STEPS[activeStep].title}
                    </h3>

                    <p className="text-sm sm:text-base text-neutral-300 font-light leading-relaxed pt-2">
                      {ATELIER_STEPS[activeStep].description}
                    </p>
                  </div>

                  {/* Highlight Metric */}
                  <div className="pt-8 border-t border-white/10 flex items-center justify-between">
                    <div>
                      <span className="text-3xl sm:text-4xl font-display font-extrabold text-white">
                        {ATELIER_STEPS[activeStep].metric}
                      </span>
                      <span className="block text-xs font-mono uppercase tracking-wider text-neutral-400 mt-1">
                        {ATELIER_STEPS[activeStep].metricLabel}
                      </span>
                    </div>

                    <button
                      onClick={() => setActiveStep((prev) => (prev + 1) % ATELIER_STEPS.length)}
                      className="inline-flex items-center space-x-2 text-xs font-mono uppercase tracking-widest text-neutral-300 hover:text-white group"
                    >
                      <span>NEXT PHASE</span>
                      <ChevronRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                    </button>
                  </div>
                </div>

                {/* Right Image */}
                <div className="lg:col-span-5 relative min-h-[300px] sm:min-h-[400px] border-t lg:border-t-0 lg:border-l border-white/10">
                  <img
                    src={ATELIER_STEPS[activeStep].image}
                    alt={ATELIER_STEPS[activeStep].title}
                    className="w-full h-full object-cover filter brightness-90 contrast-110"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-transparent to-transparent lg:hidden" />
                </div>
              </motion.div>
            </AnimatePresence>

          </div>
        </section>

        {/* ============================================================== */}
        {/* 5. SPECIFICATION METRICS (BY THE NUMBERS)                     */}
        {/* ============================================================== */}
        <section className="py-20 sm:py-28 border-b border-white/10 bg-[#08080a]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
              {METRICS.map((metric, idx) => (
                <motion.div
                  key={metric.label}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ duration: 0.5, delay: idx * 0.1 }}
                  className="p-6 border border-white/10 bg-white/[0.01] hover:border-white/30 transition-all"
                >
                  <p className="font-display font-black text-4xl sm:text-5xl text-white tracking-tight mb-2">
                    {metric.value}
                  </p>
                  <p className="text-xs font-mono uppercase tracking-widest text-neutral-300 mb-2">
                    {metric.label}
                  </p>
                  <p className="text-xs text-neutral-500 font-light leading-relaxed">
                    {metric.detail}
                  </p>
                </motion.div>
              ))}
            </div>
          </div>
        </section>

        {/* ============================================================== */}
        {/* 6. THE MANIFESTO / FOUNDER'S NOTE                              */}
        {/* ============================================================== */}
        <section id="manifesto" className="py-28 sm:py-36 border-b border-white/10 bg-[#0a0a0d] relative overflow-hidden">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center relative z-10">
            <motion.div
              initial={{ opacity: 0, scale: 0.96 }}
              whileInView={{ opacity: 1, scale: 1 }}
              viewport={{ once: true }}
              transition={{ duration: 0.8 }}
              className="space-y-8"
            >
              <span className="text-xs font-mono uppercase tracking-[0.3em] text-neutral-500">
                // THE ICONIC MANIFESTO //
              </span>

              <h2 className="font-display font-extrabold text-2xl sm:text-4xl md:text-5xl uppercase tracking-tight text-white leading-tight max-w-4xl mx-auto">
                &ldquo;WE DRESS THE RESTLESS, THE ARCHITECTS OF THE NIGHT, AND THOSE WHO UNDERSTAND THAT REAL LUXURY DOES NOT NEED TO SCREAM.&rdquo;
              </h2>

              <p className="text-neutral-400 text-sm sm:text-base font-light max-w-2xl mx-auto leading-relaxed">
                ICONIC was built in Gujarat, India, with a singular global standard.
                We believe in small production drops, zero mass-market landfills, and pieces that
                retain their dignity for decades.
              </p>

              {/* Signature Block */}
              <div className="pt-8 flex flex-col items-center justify-center space-y-2">
                <span className="font-serif italic text-2xl sm:text-3xl text-neutral-200">
                  Om Pandya
                </span>
                <span className="text-xs font-mono uppercase tracking-widest text-neutral-500">
                  FOUNDER & HEAD OF DESIGN • ICONIC CLOTHS
                </span>
              </div>
            </motion.div>
          </div>
        </section>

        {/* ============================================================== */}
        {/* 7. CALL TO ACTION: EXPLORE DROP                                */}
        {/* ============================================================== */}
        <section className="py-24 sm:py-32 bg-[#08080a] relative">
          <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <div className="p-10 sm:p-16 border border-white/20 bg-gradient-to-b from-[#121217] to-[#08080a] relative overflow-hidden">

              <div className="relative z-10 space-y-6">
                <span className="text-xs font-mono uppercase tracking-[0.25em] text-neutral-400 block">
                  NOW AVAILABLE FOR LIMITED ACQUISITION
                </span>

                <h2 className="font-display font-black text-3xl sm:text-5xl md:text-6xl uppercase tracking-tighter text-white">
                  WEAR THE HEAVYWEIGHT STANDARD.
                </h2>

                <p className="text-sm sm:text-base text-neutral-400 font-light max-w-xl mx-auto">
                  Experience the drape, texture, and uncompromising construction firsthand.
                  Limited quantities available per drop.
                </p>

                <div className="pt-4 flex flex-wrap justify-center items-center gap-4">
                  <Link
                    href="/shop"
                    className="inline-flex items-center space-x-3 bg-white text-black hover:bg-neutral-200 px-8 py-4 text-xs font-bold uppercase tracking-widest transition-all duration-300 shadow-xl"
                  >
                    <span>BROWSE SHOP</span>
                    <ArrowRight className="w-4 h-4" />
                  </Link>

                  <Link
                    href="/collections"
                    className="inline-flex items-center space-x-3 bg-white/5 hover:bg-white/10 text-white border border-white/20 px-8 py-4 text-xs font-bold uppercase tracking-widest transition-all duration-300"
                  >
                    <span>VIEW DROP ARCHIVES</span>
                    <ArrowUpRight className="w-4 h-4" />
                  </Link>
                </div>
              </div>

            </div>
          </div>
        </section>
      </div>

      {/* Video Modal Trigger */}
      <VideoModal isOpen={isVideoOpen} onClose={() => setIsVideoOpen(false)} />
    </div>
  );
}
