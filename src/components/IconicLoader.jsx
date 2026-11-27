'use client';

import React from 'react';

/**
 * IconicLoader - Minimal Luxury Streetwear Text Loader
 * Renders the clean "ICONIC" wordmark with a continuous white light sweep beam from left to right.
 * 
 * @param {boolean} fullScreen - Whether to render as fixed full-screen overlay or embedded block
 * @param {string} text - Optional subtle status text below the brand name
 * @param {string} className - Optional container styling
 */
export default function IconicLoader({
  fullScreen = true,
  text = '',
  className = '',
}) {
  const content = (
    <div className="flex flex-col items-center justify-center text-center px-4 select-none">
      {/* PURE MINIMAL WORDMARK WITH LEFT-TO-RIGHT WHITE LIGHT BEAM */}
      <h1 className="font-display font-black text-3xl sm:text-4xl md:text-5xl uppercase text-center inline-block iconic-shine pl-[0.45em]">
        ICONIC
      </h1>

      {/* HAIRLINE LASER RUNNER SYNCED WITH LIGHT BEAM */}
      <div className="iconic-laser-track">
        <div className="iconic-laser-runner" />
      </div>

      {/* OPTIONAL SUBTLE STATUS TEXT */}
      {text && (
        <p className="text-[10px] sm:text-[11px] font-mono uppercase tracking-[0.25em] text-neutral-400 mt-4 animate-pulse">
          {text}
        </p>
      )}
    </div>
  );

  if (fullScreen) {
    return (
      <div
        className={`fixed inset-0 z-50 bg-[#08080a] flex items-center justify-center transition-opacity ${className}`}
        style={{ backgroundColor: '#08080a' }}
      >
        {content}
      </div>
    );
  }

  return (
    <div className={`min-h-[200px] w-full flex items-center justify-center py-12 ${className}`}>
      {content}
    </div>
  );
}
