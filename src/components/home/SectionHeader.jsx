'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import CurtainReveal from './CurtainReveal';

function formatRemaining(ms) {
  const totalMin = Math.floor(ms / 60000);
  const d = Math.floor(totalMin / 1440);
  const h = Math.floor((totalMin % 1440) / 60);
  const m = totalMin % 60;
  const pad = (n) => String(n).padStart(2, '0');
  return d > 0 ? `${d}d ${pad(h)}h ${pad(m)}m` : `${pad(h)}h ${pad(m)}m`;
}

/** Live time-left label for sections with a real countdownEndsAt date. Hidden once it has passed. */
function Countdown({ endsAt }) {
  const [label, setLabel] = useState(null);

  useEffect(() => {
    const end = new Date(endsAt).getTime();
    if (Number.isNaN(end)) return;
    const tick = () => {
      const left = end - Date.now();
      setLabel(left > 0 ? formatRemaining(left) : null);
    };
    tick();
    const id = setInterval(tick, 30000);
    return () => clearInterval(id);
  }, [endsAt]);

  if (!label) return null;
  return (
    <p className="text-sm text-[#b5b7c0] tabular-nums">
      Ends in <span className="text-[#e8e6e1] font-semibold">{label}</span>
    </p>
  );
}

export default function SectionHeader({
  title,
  subtitle,
  badgeText,
  countdownEndsAt,
  href = '/shop',
  linkLabel = 'Shop all',
  as: Heading = 'h2',
}) {
  return (
    <header className="flex flex-col gap-5 md:flex-row md:items-end md:justify-between mb-8 sm:mb-10">
      <div className="max-w-3xl">
        {badgeText && (
          <p className="text-[13px] font-semibold text-[#e8e6e1] mb-3">{badgeText}</p>
        )}
        <CurtainReveal className="inline-block">
          <Heading className="font-sans font-black uppercase text-[#e8e6e1] tracking-[-0.03em] leading-[0.9] text-[2.4rem] sm:text-5xl lg:text-[4.25rem]">
            {title}
          </Heading>
        </CurtainReveal>
        {subtitle && (
          <p className="mt-3 text-sm sm:text-[15px] text-[#8a8d9b] max-w-md">{subtitle}</p>
        )}
      </div>

      <div className="flex items-center gap-6 md:pb-1.5">
        {countdownEndsAt && <Countdown endsAt={countdownEndsAt} />}
        <Link
          href={href}
          className="group inline-flex items-center text-sm font-semibold text-[#e8e6e1] border-b border-[#e8e6e1]/40 hover:border-[#e8e6e1] pb-0.5 transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-white"
        >
          {linkLabel}
        </Link>
      </div>
    </header>
  );
}
