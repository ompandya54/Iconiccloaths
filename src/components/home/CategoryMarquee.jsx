'use client';

// Same categories as the arches above. Decorative band, hidden from screen readers.
const WORDS = ['Oversized tees', 'Graphic tees', 'Essentials', 'New arrivals', 'Collections'];

function Row() {
  return (
    <div className="flex shrink-0 items-center">
      {WORDS.map((word, i) => (
        <span
          key={word}
          className={`px-6 sm:px-10 font-sans font-black uppercase tracking-[-0.03em] text-5xl sm:text-7xl lg:text-8xl whitespace-nowrap ${
            i % 2 === 0 ? 'text-[#e8e6e1]' : 'text-transparent'
          }`}
          style={i % 2 === 0 ? undefined : { WebkitTextStroke: '1.5px rgba(232,230,225,0.45)' }}
        >
          {word}
        </span>
      ))}
    </div>
  );
}

export default function CategoryMarquee() {
  return (
    <div aria-hidden="true" className="overflow-hidden bg-[#08080a] py-8 sm:py-12 border-y border-white/[0.06]">
      <div className="animate-marquee">
        <Row />
        <Row />
      </div>
    </div>
  );
}
