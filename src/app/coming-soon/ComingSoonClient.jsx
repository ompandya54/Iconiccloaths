'use client';

import { useState } from 'react';
import { ArrowRight, Check, Mail, MapPin } from 'lucide-react';

export default function ComingSoonClient() {
  const [email, setEmail] = useState('');
  const [status, setStatus] = useState('idle'); // idle | submitting | done | error
  const [message, setMessage] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed)) {
      setStatus('error');
      setMessage('Enter a valid email address.');
      return;
    }

    setStatus('submitting');
    setMessage('');
    try {
      const res = await fetch('/api/waitlist', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: trimmed }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.ok) {
        setStatus('error');
        setMessage(data?.message || 'Something went wrong. Please try again.');
        return;
      }
      setStatus('done');
      setMessage("You're on the list. Early access opens soon.");
      setEmail('');
    } catch {
      setStatus('error');
      setMessage('Unable to connect. Please try again.');
    }
  };

  return (
    <main className="relative flex min-h-[100svh] flex-col justify-between overflow-hidden bg-[#08080a] px-6 py-10 text-white sm:px-10 sm:py-12">
      {/* Subtle studio radial + flowing silk backdrop */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{ background: 'radial-gradient(85% 70% at 50% 44%, #131315 0%, #0b0b0d 48%, #060607 100%)' }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-75"
        style={{ mixBlendMode: 'screen' }}
      >
        <img
          src="/images/craft-silk-waves.jpg"
          alt=""
          className="h-full w-full select-none object-cover object-center"
          style={{ filter: 'brightness(0.9) contrast(1.15)' }}
        />
      </div>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'radial-gradient(120% 95% at 50% 45%, rgba(8,8,10,0.15) 45%, rgba(8,8,10,0.85) 100%)',
        }}
      />

      {/* Top Brand Wordmark */}
      <header className="relative z-10 flex items-center justify-between">
        <div className="flex flex-col items-start">
          <span className="font-serif text-xl font-bold uppercase leading-none tracking-[0.25em] text-white sm:text-2xl">
            ICONIC
          </span>
          <span className="mt-1 text-[10px] font-medium uppercase leading-tight tracking-[0.45em] text-[#8e909e]">
            CLOTHS
          </span>
        </div>

        <span className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-[#121216]/80 px-3.5 py-1.5 text-[10px] font-medium uppercase tracking-[0.32em] text-[#C9A84C] backdrop-blur-md">
          <span className="h-1.5 w-1.5 rounded-full bg-[#C9A84C]" />
          Drop 01 · Soon
        </span>
      </header>

      {/* Center Hero & Early-Access Capture */}
      <section className="relative z-10 mx-auto my-auto flex max-w-2xl flex-col items-center py-12 text-center">
        <p className="mb-4 text-[10px] font-medium uppercase tracking-[0.42em] text-[#C9A84C]">
          More Than Just A T-Shirt
        </p>

        <h1 className="font-display text-4xl font-bold uppercase leading-[0.95] tracking-tight text-white sm:text-6xl lg:text-7xl">
          Engineered
          <br />
          For The Bold.
        </h1>

        <p className="mt-6 max-w-md text-sm leading-relaxed text-[#8e909e] sm:text-base">
          260 GSM heavyweight combed cotton essentials. Crafted in small batches — our inaugural drop launches soon.
        </p>

        <form onSubmit={handleSubmit} noValidate className="mt-9 w-full max-w-md">
          {status === 'done' ? (
            <div className="flex items-center justify-center gap-2.5 rounded-full border border-[#C9A84C]/40 bg-[#121216]/85 px-6 py-4 text-xs font-medium tracking-wide text-white backdrop-blur-md">
              <Check className="h-4 w-4 shrink-0 text-[#C9A84C]" />
              <span>{message}</span>
            </div>
          ) : (
            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:rounded-full sm:border sm:border-white/10 sm:bg-[#121216]/85 sm:p-1.5 sm:backdrop-blur-md">
              <input
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  if (status === 'error') setStatus('idle');
                }}
                placeholder="Enter your email for early access"
                aria-label="Email address for early access"
                disabled={status === 'submitting'}
                className="w-full rounded-full border border-white/10 bg-[#121216]/85 px-5 py-3.5 text-sm text-white placeholder-[#8e909e] outline-none transition-colors focus:border-[#C9A84C]/60 sm:border-0 sm:bg-transparent sm:py-2.5"
              />
              <button
                type="submit"
                disabled={status === 'submitting'}
                className="inline-flex shrink-0 items-center justify-center gap-2 rounded-full bg-[#C9A84C] px-6 py-3.5 text-[11px] font-semibold uppercase tracking-[0.22em] text-[#08080a] transition-colors hover:bg-[#d9b85c] disabled:opacity-60 sm:py-3"
              >
                {status === 'submitting' ? 'Joining...' : 'Notify Me'}
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </div>
          )}

          {status === 'error' && message && (
            <p className="mt-3 text-xs text-red-400" role="alert">
              {message}
            </p>
          )}
        </form>
      </section>

      {/* Minimal Brand Footer */}
      <footer className="relative z-10 flex flex-col items-center justify-between gap-4 border-t border-white/[0.07] pt-6 text-[11px] text-[#8e909e] sm:flex-row">
        <div className="flex flex-wrap items-center justify-center gap-5">
          <a
            href="mailto:support@iconiccloths.com"
            className="inline-flex items-center gap-2 transition-colors hover:text-white"
          >
            <Mail className="h-3.5 w-3.5" />
            support@iconiccloths.com
          </a>
          <span className="inline-flex items-center gap-2">
            <MapPin className="h-3.5 w-3.5" />
            Gandhinagar, Gujarat, India
          </span>
        </div>

        <p className="uppercase tracking-[0.24em] text-[#6d6f7c]">
          © {new Date().getFullYear()} ICONIC CLOTHS
        </p>
      </footer>
    </main>
  );
}
