'use client';

import { useRef, useEffect, useState } from 'react';
import { motion, useScroll, useTransform, useReducedMotion } from 'framer-motion';
import { Play } from 'lucide-react';
import CurtainReveal from '@/components/home/CurtainReveal';

export default function StorySection({ onOpenVideo }) {
  const ref = useRef(null);
  const reduceMotion = useReducedMotion();
  const [isDesktop, setIsDesktop] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia('(min-width: 1024px)');
    const update = () => setIsDesktop(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] });
  const imageY = useTransform(scrollYProgress, [0, 1], ['-8%', '8%']);
  const parallax = isDesktop && !reduceMotion;

  return (
    <section
      id="story"
      ref={ref}
      className="relative overflow-hidden bg-[#08080a] min-h-[92svh] lg:min-h-[100svh] flex flex-col justify-end"
    >
      {/* Full-bleed photograph (oversized so the parallax never reveals an edge) */}
      <motion.div
        className="absolute inset-x-0 -top-[10%] h-[120%]"
        style={parallax ? { y: imageY } : undefined}
      >
        <img
          src="/images/story_stairs_model.jpg"
          alt="Model in Iconic Cloths streetwear sitting on city stairs at night"
          loading="lazy"
          className="h-full w-full object-cover object-[60%_center] brightness-[0.62]"
        />
      </motion.div>
      <div className="absolute inset-0 bg-gradient-to-t from-[#08080a] via-[#08080a]/30 to-[#08080a]/50" />

      <div className="relative z-10 w-full max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-14 sm:pb-20 pt-32">
        <CurtainReveal className="inline-block">
          <h2 className="font-sans font-black uppercase text-[#e8e6e1] tracking-[-0.045em] leading-[0.82] text-[19vw] sm:text-[15vw] lg:text-[11.5rem]">
            Wear
            <br />
            your story
          </h2>
        </CurtainReveal>

        <div className="mt-10 sm:mt-14 grid gap-8 lg:grid-cols-12 lg:items-end">
          <div className="lg:col-span-5 lg:col-start-1">
            <h3 className="font-sans font-black uppercase text-[#e8e6e1] text-xl sm:text-2xl tracking-tight leading-tight">
              Built for the different
            </h3>
            <p className="mt-3 text-[15px] leading-relaxed text-[#b5b7c0] max-w-md">
              Iconic Cloths is more than a brand — it&apos;s a mindset. We create premium streetwear
              for people who think differently, move differently and live with purpose.
            </p>
          </div>

          <div className="lg:col-span-4 lg:col-start-9 flex flex-col gap-6 lg:items-end">
            <p className="font-sans font-black uppercase text-[#e8e6e1]/80 text-sm tracking-[0.02em] lg:text-right">
              Good clothes, better people.
            </p>
            <button
              type="button"
              onClick={onOpenVideo}
              className="group inline-flex items-center gap-4 self-start lg:self-end text-[#e8e6e1] text-sm font-semibold focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
            >
              <span className="flex h-14 w-14 items-center justify-center rounded-full border border-[#e8e6e1]/60 transition-colors group-hover:bg-[#e8e6e1] group-hover:text-black">
                <Play className="h-4 w-4 fill-current ml-0.5" />
              </span>
              Watch the film
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
