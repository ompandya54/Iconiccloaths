'use client';

import { useRef } from 'react';
import { motion, useScroll, useSpring, useTransform, useReducedMotion } from 'framer-motion';

/**
 * Scroll-scrubbed left → right reveal. The content is uncovered by a clip-path
 * wipe while it slides in slightly from the left, driven directly by scroll
 * position: scrolling down reveals it, scrolling back up hides it again.
 *
 * `stagger` (0–0.45) shifts this element's slice of the scroll range so items
 * in the same row reveal one after another, left to right.
 * With reduced motion, the content renders as-is.
 */
export default function CurtainReveal({ children, stagger = 0, className = '' }) {
  const reduceMotion = useReducedMotion();

  if (reduceMotion) {
    return <div className={className}>{children}</div>;
  }

  return (
    <ScrubbedReveal stagger={stagger} className={className}>
      {children}
    </ScrubbedReveal>
  );
}

function ScrubbedReveal({ children, stagger, className }) {
  const ref = useRef(null);

  // 0 when the element's top reaches the bottom of the viewport, 1 when it is 45% up.
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start 0.98', 'start 0.45'] });
  const progress = useSpring(scrollYProgress, { stiffness: 140, damping: 28, mass: 0.4 });

  const start = Math.min(stagger, 0.45);
  const end = Math.min(start + 0.55, 1);

  // Hidden portion on the right, in percent. Once fully revealed, drop the clip
  // entirely so focus outlines and hover effects are not cut off.
  const clipPath = useTransform(progress, [start, end], [100, 0], { clamp: true });
  const clip = useTransform(clipPath, (v) => (v <= 0.1 ? 'none' : `inset(0 ${v}% 0 0)`));
  const x = useTransform(progress, [start, end], ['-8%', '0%'], { clamp: true });

  return (
    <motion.div ref={ref} className={className} style={{ clipPath: clip }}>
      <motion.div className="h-full" style={{ x }}>
        {children}
      </motion.div>
    </motion.div>
  );
}
