'use client';

import React, { useState, useEffect, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Sparkles,
  ShoppingBag,
  ArrowRight,
  RotateCw,
  X,
  ChevronLeft,
  ChevronRight,
  Check,
  Eye,
  Layers,
  Flame,
  ShieldCheck
} from 'lucide-react';
import Link from 'next/link';
import { useCart } from '@/context/CartContext';

// 6 Hyper-realistic Streetwear T-Shirt Models with Dedicated Design Graphics & 3D Depth
const TSHIRT_MODELS = [
  {
    id: 'tee-1',
    name: 'METAMORPHOSIS HEAVY TEE',
    colorName: 'Vintage Ecru White',
    baseColor: '#f4f0e8',
    isLight: true,
    accentColor: '#e11d48',
    fabric: '260 GSM High-Density Loopknit',
    fit: 'Boxy Drop Shoulder',
    price: 999,
    originalPrice: 1499,
    badge: 'LIMITED DROP',
    badgeColor: 'bg-rose-500/20 text-rose-300 border-rose-500/30',
    image: '/images/prod_metamorphosis.jpg',
    designImage: '/images/designs/design_metamorphosis.jpg',
    frontGraphic: {
      title: 'METAMORPHOSIS',
      sub: 'TOKYO SKATE ARCHIVE // 2026',
    },
    backGraphic: {
      title: 'CHAOS CONTROL',
      sub: 'HEAVYWEIGHT OVERSIZED SPEC',
    },
  },
  {
    id: 'tee-2',
    name: 'CHAOS & ANARCHY CYBER TEE',
    colorName: 'Vintage Raw Sand',
    baseColor: '#ece8e1',
    isLight: true,
    accentColor: '#f97316',
    fabric: '280 GSM Ultra-Combed Cotton',
    fit: 'Oversized Streetwear Cut',
    price: 1099,
    originalPrice: 1699,
    badge: 'BESTSELLER',
    badgeColor: 'bg-amber-500/20 text-amber-300 border-amber-500/30',
    image: '/images/prod_urbandrift.jpg',
    designImage: '/images/designs/design_anarchy.jpg',
    frontGraphic: {
      title: 'ANARCHY // 02',
      sub: 'SUBWAY RAW REBELLION',
    },
    backGraphic: {
      title: 'SUBWAY RUNNER',
      sub: 'LIMITED 100 PIECES WORLDWIDE',
    },
  },
  {
    id: 'tee-3',
    name: 'LOST IN TIME ANIME TEE',
    colorName: 'Pitch Black Heavy Terry',
    baseColor: '#0e0e12',
    isLight: false,
    accentColor: '#0f172a',
    fabric: '240 GSM Bio-Washed Organic Cotton',
    fit: 'Relaxed Silhouette',
    price: 899,
    originalPrice: 1299,
    badge: 'VIRAL HIT',
    badgeColor: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
    image: '/images/prod_lostintime.jpg',
    designImage: '/images/designs/design_lostintime.jpg',
    frontGraphic: {
      title: 'LOST IN TOKYO',
      sub: 'NEO-SHINJUKU NIGHTMARE',
    },
    backGraphic: {
      title: 'CYBER CITY 2026',
      sub: 'ICONIC CLOTHING CORP.',
    },
  },
  {
    id: 'tee-4',
    name: 'FALLEN ANGEL GOTHIC TEE',
    colorName: 'Obsidian Washed Black',
    baseColor: '#101115',
    isLight: false,
    accentColor: '#818cf8',
    fabric: '260 GSM French Terry Cotton',
    fit: 'Drop Shoulder Boxy',
    price: 999,
    originalPrice: 1499,
    badge: 'CORE PIECE',
    badgeColor: 'bg-purple-500/20 text-purple-300 border-purple-500/30',
    image: '/images/prod_fallenangel.jpg',
    designImage: '/images/designs/design_fallenangel.jpg',
    frontGraphic: {
      title: 'FALLEN ANGEL',
      sub: 'NEO-RENAISSANCE SCULPTURE',
    },
    backGraphic: {
      title: 'DARK REALM',
      sub: 'HIGH DENSITY PUFF PRINT',
    },
  },
  {
    id: 'tee-5',
    name: 'DISCIPLINE ARCHIVE TEE',
    colorName: 'Brutalist Pitch Black',
    baseColor: '#111215',
    isLight: false,
    accentColor: '#34d399',
    fabric: '280 GSM Compact Loopknit',
    fit: 'Architectural Boxy Cut',
    price: 849,
    originalPrice: 1249,
    badge: 'NEW DROP',
    badgeColor: 'bg-emerald-500/20 text-emerald-300 border-emerald-500/30',
    image: '/images/prod_discipline.jpg',
    designImage: '/images/designs/design_discipline.jpg',
    frontGraphic: {
      title: 'DISCIPLINE',
      sub: 'LUXURY ESSENTIAL UNIFORM',
    },
    backGraphic: {
      title: 'ARCHITECTURAL TEE',
      sub: 'ZERO COMPROMISE FORM',
    },
  },
  {
    id: 'tee-6',
    name: 'RETRO 90S SKATE TEE',
    colorName: 'Vintage Bone White',
    baseColor: '#f2ede4',
    isLight: true,
    accentColor: '#fbbf24',
    fabric: '250 GSM Enzyme-Washed Cotton',
    fit: 'Authentic 90s Skate Cut',
    price: 949,
    originalPrice: 1399,
    badge: 'ARCHIVE EXCLUSIVE',
    badgeColor: 'bg-amber-500/20 text-amber-300 border-amber-500/30',
    image: '/images/prod_romanart.jpg',
    designImage: '/images/designs/design_romanart.jpg',
    frontGraphic: {
      title: 'ACID SKATE 90s',
      sub: 'CALIFORNIA UNDERGROUND ROOTS',
    },
    backGraphic: {
      title: 'RAW DISTRESSED',
      sub: 'HAND-ENZYME WASHED GRAIN',
    },
  },
];

// Photorealistic Streetwear Garment with Real Hanger & Printed Design Artwork
function RealTshirtGarment({ model, isSelected, isFlipped }) {
  const isLight = Boolean(model.isLight);
  const uniqueId = `tee-clip-${model.id}`;

  // Organic, natural heavy streetwear drape path with drop shoulder and curved bottom hem
  const garmentPath = `
    M 112 28
    C 126 44, 174 44, 188 28
    L 258 52
    L 294 136
    L 248 152
    L 230 122
    L 230 306
    C 195 315, 105 315, 70 306
    L 70 122
    L 52 152
    L 6 136
    L 42 52
    Z
  `;

  return (
    <div className="relative w-[240px] sm:w-[280px] h-[310px] sm:h-[350px] flex items-center justify-center filter drop-shadow-[0_25px_40px_rgba(0,0,0,0.95)]">
      <svg
        viewBox="0 0 300 340"
        className="w-full h-full overflow-visible select-none pointer-events-none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <defs>
          <clipPath id={uniqueId}>
            <path d={garmentPath} />
          </clipPath>

          {/* Chrome Metal Hanger Hook Gradient */}
          <linearGradient id={`hookGrad-${model.id}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" />
            <stop offset="30%" stopColor="#e2e8f0" />
            <stop offset="65%" stopColor="#64748b" />
            <stop offset="100%" stopColor="#1e293b" />
          </linearGradient>

          {/* Volumetric Fabric Curvature & Ambient Lighting */}
          <radialGradient id={`fabricVolumetric-${model.id}`} cx="50%" cy="30%" r="65%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity={isLight ? '0.14' : '0.1'} />
            <stop offset="45%" stopColor="#ffffff" stopOpacity="0" />
            <stop offset="100%" stopColor="#000000" stopOpacity={isLight ? '0.3' : '0.55'} />
          </radialGradient>

          {/* Torso Center Spotlight */}
          <linearGradient id={`chestHighlight-${model.id}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor="#ffffff" stopOpacity="0.08" />
            <stop offset="60%" stopColor="#000000" stopOpacity="0" />
            <stop offset="100%" stopColor="#000000" stopOpacity="0.35" />
          </linearGradient>
        </defs>

        {/* 1. REALISTIC HANGER HOOK & WOODEN/TITANIUM FRAME */}
        {/* Metal hook that curls realistically over the suspended rail at Y = -18 */}
        <path
          d="M 150 24 V -10 C 150 -28, 172 -28, 172 -12 C 172 -2, 158 -2, 158 -12"
          stroke={`url(#hookGrad-${model.id})`}
          strokeWidth="3.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          fill="none"
          filter="drop-shadow(0 2px 4px rgba(0,0,0,0.8))"
        />

        {/* Metallic Swivel Mount Neck Rivet */}
        <circle cx="150" cy="22" r="3" fill="#cbd5e1" stroke="#334155" strokeWidth="0.8" />

        {/* Contoured Dark Ash Wood / Brushed Titanium Hanger Frame */}
        <path
          d="M 40 52 L 150 17 L 260 52"
          stroke="#09090b"
          strokeWidth="7"
          strokeLinecap="round"
        />
        <path
          d="M 44 51 L 150 18 L 256 51"
          stroke="#27272a"
          strokeWidth="3"
          strokeLinecap="round"
        />
        {/* Top Rim Highlight on Hanger */}
        <path
          d="M 46 50 L 150 17.5 L 254 50"
          stroke="#ffffff"
          strokeWidth="0.8"
          strokeOpacity="0.4"
          strokeLinecap="round"
        />

        {/* Inner Back Collar seen through neckline */}
        {!isFlipped && (
          <>
            <path
              d="M 112 28 C 128 16, 172 16, 188 28 C 174 40, 126 40, 112 28 Z"
              fill="#050507"
            />
            {/* Inner Woven Atelier Brand Label Tag */}
            <rect x="138" y="24" width="24" height="9" rx="1" fill="#18181b" stroke="#3f3f46" strokeWidth="0.6" />
            <text
              x="150"
              y="30.5"
              fontSize="4"
              fill="#e4e4e7"
              textAnchor="middle"
              fontWeight="bold"
              fontFamily="monospace"
              letterSpacing="0.5"
            >
              ICONIC • 260 GSM
            </text>
          </>
        )}

        {/* 2. REAL GARMENT CLOTH SILHOUETTE */}
        <g clipPath={`url(#${uniqueId})`}>
          {/* Base Fabric Color of Pure Streetwear Tee */}
          <rect x="0" y="0" width="300" height="340" fill={model.baseColor} />

          {/* Heavyweight Fabric Volumetric Shading */}
          <rect x="0" y="0" width="300" height="340" fill={`url(#fabricVolumetric-${model.id})`} />
          <rect x="0" y="0" width="300" height="340" fill={`url(#chestHighlight-${model.id})`} />

          {/* ================= ACTUAL STREETWEAR GRAPHIC PRINT ON CHEST / BACK ================= */}
          <g>
            <image
              href={model.designImage}
              x={isFlipped ? "70" : (model.id === 'tee-5' ? "75" : "88")}
              y={isFlipped ? "65" : (model.id === 'tee-5' ? "95" : "78")}
              width={isFlipped ? "160" : (model.id === 'tee-5' ? "150" : "124")}
              height={isFlipped ? "175" : (model.id === 'tee-5' ? "90" : "145")}
              preserveAspectRatio="xMidYMid contain"
              style={{
                filter: isLight
                  ? 'drop-shadow(0 2px 5px rgba(0,0,0,0.3)) contrast(1.08)'
                  : 'drop-shadow(0 2px 7px rgba(0,0,0,0.8)) contrast(1.15)',
                mixBlendMode: isLight ? 'multiply' : 'normal',
              }}
            />
          </g>

          {/* Natural Armpit / Drop Shoulder Crease Shadows */}
          <path d="M 42 52 L 70 122 L 52 152 Z" fill="#000000" opacity={isLight ? '0.2' : '0.35'} />
          <path d="M 258 52 L 230 122 L 248 152 Z" fill="#000000" opacity={isLight ? '0.2' : '0.35'} />

          {/* Vertical Drape Folds (Heavy French Terry Sag) */}
          <path d="M 70 122 Q 88 210 70 300" stroke="#000000" strokeWidth="4" opacity={isLight ? '0.15' : '0.25'} fill="none" />
          <path d="M 73 122 Q 91 210 73 300" stroke="#ffffff" strokeWidth="1" opacity={isLight ? '0.2' : '0.08'} fill="none" />
          <path d="M 230 122 Q 212 210 230 300" stroke="#000000" strokeWidth="4" opacity={isLight ? '0.15' : '0.25'} fill="none" />
          <path d="M 227 122 Q 209 210 227 300" stroke="#ffffff" strokeWidth="1" opacity={isLight ? '0.2' : '0.08'} fill="none" />

          {/* Chest Center Contour Fold */}
          <path d="M 125 150 Q 120 220 115 305" stroke="#000000" strokeWidth="2.5" opacity={isLight ? '0.1' : '0.15'} fill="none" />
          <path d="M 175 150 Q 180 220 185 305" stroke="#000000" strokeWidth="2.5" opacity={isLight ? '0.1' : '0.15'} fill="none" />

          {/* 3. RIBBED CREWNECK COLLAR BAND */}
          <path
            d={isFlipped
              ? "M 112 28 C 126 34, 174 34, 188 28 C 176 38, 124 38, 112 28 Z"
              : "M 112 28 C 126 44, 174 44, 188 28 C 176 48, 124 48, 112 28 Z"}
            fill={model.baseColor}
            stroke="#000000"
            strokeWidth="0.8"
          />
          {/* Rib Stitch Line & Top Highlight */}
          <path
            d={isFlipped
              ? "M 114 29 C 127 34, 173 34, 186 29"
              : "M 114 30 C 127 43, 173 43, 186 30"}
            stroke="#ffffff"
            strokeWidth="0.8"
            strokeOpacity={isLight ? '0.45' : '0.2'}
            fill="none"
          />

          {/* Bottom Hem Double-Needle Lockstitch */}
          <path
            d="M 72 301 C 105 310, 195 310, 228 301"
            stroke="#ffffff"
            strokeWidth="0.6"
            strokeOpacity={isLight ? '0.35' : '0.12'}
            strokeDasharray="2.5 1.5"
            fill="none"
          />
        </g>

        {/* 3D Cloth Edge Thickness / Rim Specular Light */}
        <path
          d={garmentPath}
          fill="none"
          stroke="#ffffff"
          strokeWidth="0.75"
          strokeOpacity={isSelected ? '0.3' : '0.15'}
        />
      </svg>
    </div>
  );
}

export default function FloatingRackHero({
  title = 'THE SUSPENDED RACK',
  subtitle = 'PHYSICAL ARCHIVE • 3D GARMENT EXHIBIT',
}) {
  const { addToCart } = useCart();
  const [selectedIndex, setSelectedIndex] = useState(null);
  const [selectedSize, setSelectedSize] = useState('L');
  const [isFlipped, setIsFlipped] = useState(false);
  const [addedSuccess, setAddedSuccess] = useState(false);
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });
  const containerRef = useRef(null);

  // Keyboard shortcut: ESC returns tee to rack
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === 'Escape' && selectedIndex !== null) {
        setSelectedIndex(null);
        setIsFlipped(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [selectedIndex]);

  // Subtle interactive 3D rack parallax from cursor
  const handleMouseMove = (e) => {
    if (!containerRef.current) return;
    const rect = containerRef.current.getBoundingClientRect();
    const x = (e.clientX - rect.left) / rect.width - 0.5;
    const y = (e.clientY - rect.top) / rect.height - 0.5;
    setMousePos({ x, y });
  };

  const handleTshirtClick = (index) => {
    if (selectedIndex === index) {
      setSelectedIndex(null);
      setIsFlipped(false);
      setAddedSuccess(false);
    } else {
      setSelectedIndex(index);
      setIsFlipped(false);
      setAddedSuccess(false);
    }
  };

  const handleClose = () => {
    setSelectedIndex(null);
    setIsFlipped(false);
    setAddedSuccess(false);
  };

  const handleAddToCart = (tee) => {
    addToCart(
      {
        id: tee.id,
        name: tee.name,
        price: tee.price,
        image: tee.image || '/images/prod_fallenangel.jpg',
      },
      tee.colorName,
      selectedSize,
      1
    );
    setAddedSuccess(true);
    setTimeout(() => setAddedSuccess(false), 2200);
  };

  const selectedTee = selectedIndex !== null ? TSHIRT_MODELS[selectedIndex] : null;

  return (
    <section
      ref={containerRef}
      onMouseMove={handleMouseMove}
      className="relative w-full min-h-[95vh] sm:min-h-screen bg-[#070709] text-white overflow-hidden flex flex-col justify-between pt-24 sm:pt-28 pb-10 select-none border-b border-white/10"
      style={{ perspective: 1800 }}
    >
      {/* ================= 1. LUXURY STUDIO STAGE ATMOSPHERE ================= */}
      {/* Overhead Volumetric Spotlight beaming down directly onto the rail */}
      <div
        className="absolute top-0 left-1/2 -translate-x-1/2 w-[950px] h-[600px] pointer-events-none transition-all duration-700 ease-out"
        style={{
          background:
            selectedIndex !== null
              ? 'radial-gradient(ellipse 65% 55% at 50% 0%, rgba(255, 255, 255, 0.22) 0%, rgba(99, 102, 241, 0.12) 40%, transparent 75%)'
              : 'radial-gradient(ellipse 60% 48% at 50% 0%, rgba(255, 255, 255, 0.16) 0%, rgba(59, 130, 246, 0.06) 45%, transparent 75%)',
        }}
      />

      {/* Cyberpunk Ambient Darkroom Glows */}
      <div className="absolute top-1/4 -left-36 w-[450px] h-[450px] bg-blue-600/10 rounded-full blur-[150px] pointer-events-none" />
      <div className="absolute top-1/3 -right-36 w-[450px] h-[450px] bg-purple-600/10 rounded-full blur-[150px] pointer-events-none" />

      {/* Sleek Faded Runway Watermark in Background */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none overflow-hidden select-none">
        <span
          className="text-[14vw] font-black tracking-tighter text-white/[0.02] uppercase whitespace-nowrap transition-transform duration-700 ease-out font-sans"
          style={{
            transform: `translate3d(${mousePos.x * -35}px, ${mousePos.y * -20}px, 0)`,
          }}
        >
          ICONIC 2026 ARCHIVE
        </span>
      </div>

      {/* Ground Perspective Grid Floor with Floor Reflection */}
      <div
        className="absolute bottom-0 inset-x-0 h-48 pointer-events-none opacity-20"
        style={{
          background:
            'linear-gradient(to top, rgba(255,255,255,0.08) 1px, transparent 1px), linear-gradient(to right, rgba(255,255,255,0.08) 1px, transparent 1px)',
          backgroundSize: '48px 48px',
          transform: 'perspective(450px) rotateX(68deg)',
          transformOrigin: 'bottom center',
        }}
      />

      {/* ================= 2. HEADER INTRO ================= */}
      <div className="relative z-20 max-w-7xl mx-auto px-4 sm:px-6 w-full text-center space-y-3">
        {/* Eyebrow Pill */}
        <div className="inline-flex items-center space-x-2 px-4 py-1.5 rounded-full bg-white/[0.06] border border-white/15 backdrop-blur-md text-[11px] font-bold tracking-[0.25em] text-gray-300 uppercase shadow-2xl">
          <Sparkles className="w-3.5 h-3.5 text-blue-400 animate-pulse" />
          <span>{subtitle}</span>
        </div>

        {/* Section Heading */}
        <h1 className="text-3xl sm:text-5xl md:text-6xl font-black uppercase tracking-tight text-white leading-none font-sans drop-shadow-2xl">
          {title}
        </h1>

        {/* Dynamic Instructional Subtitle */}
        <p className="text-xs sm:text-sm text-gray-400 font-normal max-w-xl mx-auto leading-relaxed">
          {selectedIndex !== null ? (
            <span className="text-blue-400 font-semibold tracking-wide animate-pulse">
              Inspecting Piece #{selectedIndex + 1}: {selectedTee?.name}. Click again or hit ESC to return to rack.
            </span>
          ) : (
            <span>
              Real heavyweight streetwear silhouettes hanging freely in 3D air.{' '}
              <strong className="text-white">Click any garment</strong> to part the rack &amp; rotate it front-facing.
            </span>
          )}
        </p>
      </div>

      {/* ================= 3. THE 3D SUSPENDED CLOTHING RACK ================= */}
      <div className="relative z-30 w-full max-w-6xl mx-auto px-2 sm:px-6 my-auto pt-10 pb-4">
        {/* Backdrop overlay to dismiss active inspection */}
        {selectedIndex !== null && (
          <div
            onClick={handleClose}
            className="fixed inset-0 z-10 cursor-pointer"
            title="Click outside to return garment to rack"
          />
        )}

        {/* ----------------- METALLIC STAINLESS STEEL POLE / RAIL ----------------- */}
        <div className="relative w-full max-w-5xl mx-auto mb-[-14px] z-20">
          {/* Ceiling Aircraft Suspension Cables */}
          <div className="absolute -top-36 left-24 w-[1.5px] h-36 bg-gradient-to-b from-white/10 via-white/40 to-white/70 shadow-[0_0_10px_rgba(255,255,255,0.4)]" />
          <div className="absolute -top-36 right-24 w-[1.5px] h-36 bg-gradient-to-b from-white/10 via-white/40 to-white/70 shadow-[0_0_10px_rgba(255,255,255,0.4)]" />

          {/* Stainless Mounting Brackets */}
          <div className="absolute -top-2 left-22 w-5 h-5 rounded-full bg-slate-300 border border-white shadow-[0_0_12px_rgba(255,255,255,0.6)] z-30" />
          <div className="absolute -top-2 right-22 w-5 h-5 rounded-full bg-slate-300 border border-white shadow-[0_0_12px_rgba(255,255,255,0.6)] z-30" />

          {/* The Rail Bar (Brushed Titanium Tube) */}
          <div
            className="w-full h-3 rounded-full relative shadow-[0_15px_30px_rgba(0,0,0,0.95),0_0_20px_rgba(255,255,255,0.2)] overflow-hidden"
            style={{
              background:
                'linear-gradient(180deg, #f4f4f5 0%, #ffffff 35%, #71717a 65%, #18181b 100%)',
            }}
          >
            <div className="absolute top-0.5 inset-x-0 h-[1px] bg-white/95" />
            <div className="absolute bottom-0 inset-x-0 h-[1.5px] bg-black/70" />
          </div>

          {/* Precision End Caps */}
          <div className="absolute -left-3 -top-1 w-5 h-5 rounded-full bg-zinc-900 border-2 border-slate-300 shadow-[0_0_14px_rgba(59,130,246,0.9)] flex items-center justify-center">
            <span className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-ping" />
          </div>
          <div className="absolute -right-3 -top-1 w-5 h-5 rounded-full bg-zinc-900 border-2 border-slate-300 shadow-[0_0_14px_rgba(59,130,246,0.9)] flex items-center justify-center">
            <span className="w-1.5 h-1.5 rounded-full bg-blue-400 animate-ping" />
          </div>
        </div>

        {/* ----------------- 3D GARMENTS HANGING FREELY ON THE RAIL ----------------- */}
        <div
          className="relative w-full max-w-5xl mx-auto flex items-center justify-center min-h-[460px] sm:min-h-[520px]"
          style={{
            transformStyle: 'preserve-3d',
            transform: `rotateY(${mousePos.x * 6}deg) rotateX(${mousePos.y * -3}deg)`,
            transition: 'transform 0.25s cubic-bezier(0.2, 0.8, 0.2, 1)',
          }}
        >
          {TSHIRT_MODELS.map((model, index) => {
            const isSelected = selectedIndex === index;
            const hasSelection = selectedIndex !== null;

            // 3D positioning calculations:
            let xOffset = 0;
            let zOffset = 0;
            let yOffset = 0;
            let rotateYAngle = -62; // True showroom sideways rack perspective angle
            let itemScale = 1;
            let itemOpacity = 1;
            let filterStyle = 'none';

            if (hasSelection) {
              if (isSelected) {
                // The clicked t-shirt rotates to front flat (0deg) or 180deg (back view), moves forward in 3D, scales up
                xOffset = 0;
                zOffset = 290;
                yOffset = -22;
                rotateYAngle = isFlipped ? 180 : 0;
                itemScale = 1.38;
                itemOpacity = 1;
                filterStyle = 'none';
              } else if (index < selectedIndex) {
                // T-shirts to the left: slide smoothly apart to the left and push backward
                const dist = selectedIndex - index;
                xOffset = -(160 + dist * 44);
                zOffset = -150 - dist * 25;
                yOffset = 8;
                rotateYAngle = -52;
                itemScale = 0.78;
                itemOpacity = 0.25;
                filterStyle = 'blur(2px) grayscale(30%)';
              } else {
                // T-shirts to the right: slide smoothly apart to the right and push backward
                const dist = index - selectedIndex;
                xOffset = 160 + dist * 44;
                zOffset = -150 - dist * 25;
                yOffset = 8;
                rotateYAngle = -24;
                itemScale = 0.78;
                itemOpacity = 0.25;
                filterStyle = 'blur(2px) grayscale(30%)';
              }
            } else {
              // Idle state on the rack: spaced along the horizontal pole
              const centerIndex = (TSHIRT_MODELS.length - 1) / 2;
              xOffset = (index - centerIndex) * 115;
              zOffset = -(Math.abs(index - centerIndex) * 12);
              rotateYAngle = -38;
              itemScale = 1;
              itemOpacity = 1;
              filterStyle = 'none';
            }

            // Continuous ambient air sway physics: gentle sine waves with staggered phase offsets
            const breezeDur = 4.4 + (index % 3) * 0.9;
            const breezeDelay = index * 0.35;

            return (
              <motion.div
                key={model.id}
                onClick={(e) => {
                  e.stopPropagation();
                  handleTshirtClick(index);
                }}
                className={`absolute top-0 flex flex-col items-center cursor-pointer select-none ${
                  isSelected ? 'z-50 pointer-events-auto' : 'z-20 hover:z-40'
                }`}
                animate={{
                  x: xOffset,
                  y: isSelected ? yOffset : [yOffset, yOffset + 5, yOffset - 4, yOffset + 3, yOffset],
                  z: zOffset,
                  rotateY: rotateYAngle,
                  rotateZ: isSelected ? 0 : [-1.8, 2.2, -1.5, 1.8, -1.8],
                  scale: itemScale,
                  opacity: itemOpacity,
                  filter: filterStyle,
                }}
                transition={{
                  x: { type: 'spring', stiffness: 220, damping: 24 },
                  z: { type: 'spring', stiffness: 220, damping: 24 },
                  rotateY: { type: 'spring', stiffness: 190, damping: 22 },
                  scale: { type: 'spring', stiffness: 220, damping: 24 },
                  opacity: { duration: 0.35 },
                  // Ambient breeze swaying:
                  y: isSelected
                    ? { type: 'spring', stiffness: 260, damping: 24 }
                    : { repeat: Infinity, duration: breezeDur, delay: breezeDelay, ease: 'easeInOut' },
                  rotateZ: isSelected
                    ? { type: 'spring', stiffness: 260, damping: 24 }
                    : { repeat: Infinity, duration: breezeDur + 0.6, delay: breezeDelay, ease: 'easeInOut' },
                }}
                style={{
                  transformStyle: 'preserve-3d',
                  transformOrigin: 'top center',
                }}
              >
                {/* Ribbon Badge Pill Floating above garment */}
                <div
                  className="mb-1 pointer-events-none transition-all duration-300"
                  style={{
                    opacity: isSelected ? 1 : 0.8,
                    transform: isSelected ? 'scale(1.1) translateY(-6px)' : 'scale(0.85)',
                  }}
                >
                  <span
                    className={`px-2 py-0.5 rounded text-[8.5px] font-black tracking-wider uppercase border backdrop-blur-md ${model.badgeColor}`}
                  >
                    {model.badge}
                  </span>
                </div>

                {/* THE ACTUAL T-SHIRT GARMENT (NO CARDS!) */}
                <RealTshirtGarment
                  model={model}
                  isSelected={isSelected}
                  isFlipped={isFlipped && isSelected}
                />

                {/* Garment Quick Label (idle state) */}
                {!isSelected && (
                  <div className="mt-2 text-center pointer-events-none opacity-80 group-hover:opacity-100 transition-opacity">
                    <p className="text-[10px] font-black uppercase text-white tracking-wider max-w-[140px] truncate">
                      {model.name.replace(' TEE', '')}
                    </p>
                    <p className="text-[10px] font-bold text-gray-300 mt-0.5">₹{model.price}</p>
                  </div>
                )}

                {/* Real Floor Shadow matching garment width */}
                <div
                  className="w-36 h-4 rounded-full bg-black/80 blur-md mt-4 transition-all duration-300 pointer-events-none"
                  style={{
                    transform: isSelected ? 'scale(1.6)' : 'scale(0.9)',
                    opacity: isSelected ? 0.9 : 0.45,
                  }}
                />
              </motion.div>
            );
          })}
        </div>

        {/* ----------------- FLOATING INSPECTION & PURCHASE CARD ----------------- */}
        <AnimatePresence>
          {selectedTee && (
            <motion.div
              initial={{ opacity: 0, y: 35, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 25, scale: 0.95 }}
              transition={{ type: 'spring', stiffness: 280, damping: 25 }}
              className="relative z-40 max-w-xl mx-auto mt-6 bg-zinc-950/95 border border-white/15 rounded-2xl p-4 sm:p-5 shadow-[0_25px_60px_rgba(0,0,0,0.95)] backdrop-blur-2xl"
            >
              <div className="flex items-start justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center space-x-2">
                    <span className="text-[10px] font-black tracking-widest uppercase px-2 py-0.5 rounded bg-blue-500/20 text-blue-300 border border-blue-500/30">
                      {selectedTee.fabric}
                    </span>
                    <span className="text-gray-400 text-xs">•</span>
                    <span className="text-[11px] text-gray-400 uppercase tracking-wider font-semibold">
                      {selectedTee.fit}
                    </span>
                  </div>

                  <h3 className="text-base sm:text-lg font-black uppercase tracking-tight text-white leading-tight font-sans">
                    {selectedTee.name}
                  </h3>

                  <p className="text-xs text-gray-400 leading-relaxed font-mono">
                    Colorway: <span className="text-white font-bold">{selectedTee.colorName}</span>
                  </p>
                </div>

                <div className="flex items-center space-x-1.5">
                  {/* 3D Flip to Front / Back */}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setIsFlipped(!isFlipped);
                    }}
                    className={`flex items-center space-x-1.5 px-3 py-1.5 rounded-full text-xs font-bold uppercase tracking-wider transition-all border ${
                      isFlipped
                        ? 'bg-blue-600 text-white border-blue-500 shadow-lg'
                        : 'bg-white/10 text-gray-300 hover:text-white border-white/15'
                    }`}
                    title={isFlipped ? 'View Front Print' : 'View Back Print'}
                  >
                    <RotateCw className="w-3.5 h-3.5" />
                    <span>{isFlipped ? 'Front View' : 'Back View'}</span>
                  </button>

                  {/* Close / Return to Rack */}
                  <button
                    onClick={handleClose}
                    className="p-1.5 rounded-full bg-white/5 hover:bg-white/15 text-gray-300 hover:text-white transition-colors border border-white/10"
                    title="Return to rack (ESC)"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Price & Size Selector Row */}
              <div className="mt-4 pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-3">
                {/* Price Display */}
                <div className="flex items-baseline space-x-2.5">
                  <span className="text-xl sm:text-2xl font-black text-white">
                    ₹{selectedTee.price}
                  </span>
                  {selectedTee.originalPrice && selectedTee.originalPrice > selectedTee.price && (
                    <span className="text-xs text-gray-500 line-through">
                      ₹{selectedTee.originalPrice}
                    </span>
                  )}
                  <span className="text-[11px] font-bold text-emerald-400">
                    SAVE {Math.round(((selectedTee.originalPrice - selectedTee.price) / selectedTee.originalPrice) * 100)}%
                  </span>
                </div>

                {/* Size Selector Pills */}
                <div className="flex items-center space-x-1.5">
                  <span className="text-[10px] font-bold text-gray-400 uppercase mr-1">Size:</span>
                  {['S', 'M', 'L', 'XL', 'XXL'].map((sz) => (
                    <button
                      key={sz}
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedSize(sz);
                      }}
                      className={`w-7 h-7 rounded-lg text-xs font-black transition-all ${
                        selectedSize === sz
                          ? 'bg-white text-black shadow-lg scale-105'
                          : 'bg-white/5 text-gray-300 hover:bg-white/10 border border-white/10'
                      }`}
                    >
                      {sz}
                    </button>
                  ))}
                </div>
              </div>

              {/* Action Buttons: Add to Bag & Return */}
              <div className="mt-4 grid grid-cols-2 gap-2.5">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleAddToCart(selectedTee);
                  }}
                  className={`w-full py-3 px-4 rounded-xl font-bold text-xs uppercase tracking-wider flex items-center justify-center space-x-2 transition-all shadow-xl ${
                    addedSuccess
                      ? 'bg-emerald-500 text-black'
                      : 'bg-white hover:bg-gray-200 text-black'
                  }`}
                >
                  {addedSuccess ? (
                    <>
                      <Check className="w-4 h-4" />
                      <span>ADDED TO CART!</span>
                    </>
                  ) : (
                    <>
                      <ShoppingBag className="w-4 h-4" />
                      <span>ADD TO BAG</span>
                    </>
                  )}
                </button>

                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    handleClose();
                  }}
                  className="w-full py-3 px-4 rounded-xl bg-white/10 hover:bg-white/15 text-white font-bold text-xs uppercase tracking-wider flex items-center justify-center space-x-1.5 border border-white/10 transition-colors"
                >
                  <span>RETURN TO RACK</span>
                  <X className="w-3.5 h-3.5 ml-1" />
                </button>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* ----------------- RACK NAVIGATION ARROWS & DOTS ----------------- */}
        <div className="flex items-center justify-between max-w-5xl mx-auto px-4 mt-6">
          <button
            onClick={(e) => {
              e.stopPropagation();
              setSelectedIndex((prev) => (prev === null ? 0 : prev > 0 ? prev - 1 : TSHIRT_MODELS.length - 1));
              setIsFlipped(false);
            }}
            className="flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-white/5 hover:bg-white/15 text-gray-300 hover:text-white transition-all border border-white/10 text-xs font-bold tracking-wider uppercase backdrop-blur-md"
          >
            <ChevronLeft className="w-4 h-4" />
            <span className="hidden sm:inline">PREV GARMENT</span>
          </button>

          {/* Quick Counter Indicator Dots */}
          <div className="flex items-center space-x-2">
            {TSHIRT_MODELS.map((_, dotIdx) => (
              <button
                key={dotIdx}
                onClick={(e) => {
                  e.stopPropagation();
                  handleTshirtClick(dotIdx);
                }}
                className={`transition-all rounded-full ${
                  selectedIndex === dotIdx
                    ? 'w-6 h-1.5 bg-blue-400'
                    : 'w-1.5 h-1.5 bg-white/20 hover:bg-white/50'
                }`}
                title={`Item ${dotIdx + 1}`}
              />
            ))}
          </div>

          <button
            onClick={(e) => {
              e.stopPropagation();
              setSelectedIndex((prev) => (prev === null ? 0 : prev < TSHIRT_MODELS.length - 1 ? prev + 1 : 0));
              setIsFlipped(false);
            }}
            className="flex items-center space-x-2 px-3.5 py-1.5 rounded-full bg-white/5 hover:bg-white/15 text-gray-300 hover:text-white transition-all border border-white/10 text-xs font-bold tracking-wider uppercase backdrop-blur-md"
          >
            <span className="hidden sm:inline">NEXT GARMENT</span>
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* ================= 4. BOTTOM LUXURY FABRIC SPECS ================= */}
      <div className="relative z-20 max-w-7xl mx-auto px-4 sm:px-6 w-full pt-4">
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 py-3.5 px-6 rounded-2xl bg-white/[0.02] border border-white/10 backdrop-blur-md text-center">
          <div>
            <p className="text-[10px] font-bold tracking-[0.2em] text-gray-400 uppercase">HEAVYWEIGHT TERRY</p>
            <p className="text-xs sm:text-sm font-black text-white mt-0.5">240–280 GSM</p>
          </div>
          <div>
            <p className="text-[10px] font-bold tracking-[0.2em] text-gray-400 uppercase">STREETWEAR SILHOUETTE</p>
            <p className="text-xs sm:text-sm font-black text-white mt-0.5">DROP SHOULDER BOXY</p>
          </div>
          <div>
            <p className="text-[10px] font-bold tracking-[0.2em] text-gray-400 uppercase">SCREENPRINT TECH</p>
            <p className="text-xs sm:text-sm font-black text-white mt-0.5">HIGH-DENSITY PUFF INK</p>
          </div>
          <div>
            <p className="text-[10px] font-bold tracking-[0.2em] text-gray-400 uppercase">ARCHIVE RUN</p>
            <p className="text-xs sm:text-sm font-black text-emerald-400 mt-0.5">LIMITED EDITION CAPSULE</p>
          </div>
        </div>
      </div>
    </section>
  );
}
