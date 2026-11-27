'use client';

import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Mail,
  Phone,
  Clock,
  MapPin,
  Send,
  CheckCircle2,
  ChevronDown,
  Copy,
  Check,
  ArrowUpRight,
  ShieldCheck,
  RotateCcw,
  Package,
} from 'lucide-react';

const TOPICS = [
  { id: 'order', label: 'Order Inquiry' },
  { id: 'size', label: 'Size & Fit' },
  { id: 'exchange', label: 'Exchange / Return' },
  { id: 'collab', label: 'Collabs' },
  { id: 'other', label: 'General' },
];

const FAQS = [
  {
    q: 'How long does domestic shipping take?',
    a: 'Dispatched within 24 hours from our atelier. Express delivery takes 2 to 4 business days across India.',
  },
  {
    q: 'What is your exchange & return policy?',
    a: 'We offer a 7-day hassle-free exchange window with free doorstep reverse pickup. Tags must be intact.',
  },
  {
    q: 'How do I choose my size for oversized fits?',
    a: 'Order your standard size for the intended boxy oversized streetwear silhouette, or size down by one for a standard fit.',
  },
  {
    q: 'How should I wash 240+ GSM heavyweight tees?',
    a: 'Cold machine wash inside-out with like colors. Hang dry in shade to maintain fabric integrity and puff print vibrancy.',
  },
];

export default function ContactClient() {
  const [topic, setTopic] = useState('order');
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    orderId: '',
    message: '',
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [activeFaq, setActiveFaq] = useState(null);

  const handleCopyEmail = () => {
    navigator.clipboard.writeText('concierge@iconiccloths.com');
    setCopiedEmail(true);
    setTimeout(() => setCopiedEmail(false), 2000);
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!formData.name || !formData.email || !formData.message) return;

    setIsSubmitting(true);
    setTimeout(() => {
      setIsSubmitting(false);
      setIsSubmitted(true);
      setFormData({
        name: '',
        email: '',
        phone: '',
        orderId: '',
        message: '',
      });
    }, 1000);
  };

  return (
    <div className="bg-[#08080a] text-white min-h-[calc(100vh-80px)] selection:bg-white selection:text-black pt-20 sm:pt-24 pb-12">
      <div className="max-w-6xl mx-auto px-4 sm:px-6">
        
        {/* ================= COMPACT EDITORIAL HEADER ================= */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-5 mb-6 border-b border-white/10">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold uppercase tracking-[0.08em] text-white">
              CONTACT &amp; CLIENT SERVICES
            </h1>
          </div>
          <p className="text-xs text-neutral-400 max-w-sm leading-relaxed">
            Direct line to the ICONIC atelier. Reach out for order tracking, size advice, exchanges, or custom drops.
          </p>
        </div>

        {/* ================= 2-COLUMN TIGHT SPLIT ================= */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          
          {/* LEFT COLUMN: DIRECT CHANNELS + FAQ + PERKS (5 Cols) */}
          <div className="lg:col-span-5 space-y-4">
            
            {/* Direct Channels Cards (Compact side-by-side or stacked) */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-1 gap-3">
              
              {/* Email Card with 1-click Copy */}
              <div className="p-4 bg-[#0e0e13] border border-white/10 hover:border-white/25 transition-colors">
                <div className="flex items-start justify-between">
                  <div className="flex items-center space-x-2.5">
                    <div className="w-7 h-7 bg-white/5 border border-white/10 flex items-center justify-center text-white shrink-0">
                      <Mail className="w-3.5 h-3.5" />
                    </div>
                    <div>
                      <span className="text-[10px] font-mono uppercase tracking-wider text-neutral-400 block">
                        EMAIL DISPATCH
                      </span>
                      <a
                        href="mailto:concierge@iconiccloths.com"
                        className="text-xs font-semibold text-white hover:underline"
                      >
                        concierge@iconiccloths.com
                      </a>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={handleCopyEmail}
                    className="p-1.5 text-neutral-400 hover:text-white hover:bg-white/5 transition-colors"
                    title="Copy email"
                  >
                    {copiedEmail ? (
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                    ) : (
                      <Copy className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
              </div>

              {/* WhatsApp Card */}
              <a
                href="https://wa.me/919876543210"
                target="_blank"
                rel="noopener noreferrer"
                className="group p-4 bg-[#0e0e13] border border-white/10 hover:border-white/25 transition-colors block"
              >
                <div className="flex items-start justify-between">
                  <div className="flex items-center space-x-2.5">
                    <div className="w-7 h-7 bg-white/5 border border-white/10 flex items-center justify-center text-white shrink-0 group-hover:bg-white group-hover:text-black transition-colors">
                      <Phone className="w-3.5 h-3.5" />
                    </div>
                    <div>
                      <span className="text-[10px] font-mono uppercase tracking-wider text-neutral-400 block">
                        WHATSAPP CONCIERGE
                      </span>
                      <span className="text-xs font-semibold text-white">
                        +91 98765 43210
                      </span>
                    </div>
                  </div>
                  <ArrowUpRight className="w-3.5 h-3.5 text-neutral-400 group-hover:text-white transition-colors" />
                </div>
              </a>

            </div>

            {/* Atelier Operating Specs */}
            <div className="p-3.5 bg-[#0e0e13] border border-white/10 flex flex-wrap items-center justify-between gap-2 text-[11px] text-neutral-400">
              <div className="flex items-center space-x-2">
                <Clock className="w-3.5 h-3.5 text-neutral-500" />
                <span>Mon – Sat: 10:00 AM – 7:00 PM IST</span>
              </div>
              <div className="flex items-center space-x-2">
                <MapPin className="w-3.5 h-3.5 text-neutral-500" />
                <span>Gujarat, India</span>
              </div>
            </div>

            {/* Micro Guarantees Bar */}
            <div className="grid grid-cols-3 gap-2 text-center">
              <div className="py-2.5 px-2 bg-white/[0.02] border border-white/5">
                <Package className="w-3.5 h-3.5 text-neutral-400 mx-auto mb-1" />
                <span className="text-[10px] font-mono uppercase text-neutral-300 block tracking-wider">
                  2-4D EXPRESS
                </span>
              </div>
              <div className="py-2.5 px-2 bg-white/[0.02] border border-white/5">
                <RotateCcw className="w-3.5 h-3.5 text-neutral-400 mx-auto mb-1" />
                <span className="text-[10px] font-mono uppercase text-neutral-300 block tracking-wider">
                  7-DAY RETURN
                </span>
              </div>
              <div className="py-2.5 px-2 bg-white/[0.02] border border-white/5">
                <ShieldCheck className="w-3.5 h-3.5 text-neutral-400 mx-auto mb-1" />
                <span className="text-[10px] font-mono uppercase text-neutral-300 block tracking-wider">
                  240+ GSM
                </span>
              </div>
            </div>

            {/* Compact FAQ Accordion */}
            <div className="space-y-1.5 pt-1">
              <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-neutral-500 block mb-1.5">
                FREQUENTLY ASKED
              </span>

              {FAQS.map((faq, i) => (
                <div
                  key={i}
                  className="border border-white/10 bg-[#0e0e13] overflow-hidden"
                >
                  <button
                    type="button"
                    onClick={() => setActiveFaq(activeFaq === i ? null : i)}
                    className="w-full text-left py-2.5 px-3.5 flex items-center justify-between text-xs font-medium text-neutral-200 hover:text-white transition-colors"
                  >
                    <span>{faq.q}</span>
                    <ChevronDown
                      className={`w-3.5 h-3.5 text-neutral-400 transition-transform duration-200 shrink-0 ml-2 ${
                        activeFaq === i ? 'rotate-180 text-white' : ''
                      }`}
                    />
                  </button>
                  <AnimatePresence>
                    {activeFaq === i && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        transition={{ duration: 0.2 }}
                        className="px-3.5 pb-3 text-xs text-neutral-400 font-light leading-relaxed border-t border-white/5 pt-2"
                      >
                        {faq.a}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>
              ))}
            </div>

          </div>

          {/* RIGHT COLUMN: DIRECT DISPATCH FORM TERMINAL (7 Cols) */}
          <div className="lg:col-span-7">
            <div className="p-5 sm:p-6 bg-[#0e0e13] border border-white/10 relative">
              
              <div className="mb-4 pb-3 border-b border-white/10">
                <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-neutral-400 block">
                  DIRECT ATELIER DISPATCH
                </span>
                <h2 className="text-base sm:text-lg font-bold uppercase tracking-[0.06em] text-white">
                  SEND A MESSAGE
                </h2>
              </div>

              {/* Topic Selector Pills */}
              <div className="mb-4">
                <label className="text-[10px] font-mono uppercase tracking-wider text-neutral-400 block mb-2">
                  Select Topic
                </label>
                <div className="flex flex-wrap gap-1.5">
                  {TOPICS.map((t) => (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => setTopic(t.id)}
                      className={`px-2.5 py-1 text-[11px] font-medium uppercase tracking-wider border transition-all ${
                        topic === t.id
                          ? 'bg-white text-black border-white'
                          : 'bg-white/5 text-neutral-400 border-white/10 hover:border-white/25 hover:text-white'
                      }`}
                    >
                      {t.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Form or Success State */}
              <AnimatePresence mode="wait">
                {isSubmitted ? (
                  <motion.div
                    initial={{ opacity: 0, scale: 0.98 }}
                    animate={{ opacity: 1, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.98 }}
                    className="p-6 bg-emerald-500/10 border border-emerald-500/25 text-center space-y-3 my-4"
                  >
                    <div className="w-10 h-10 rounded-full bg-emerald-500/20 border border-emerald-500/40 flex items-center justify-center mx-auto text-emerald-400">
                      <CheckCircle2 className="w-5 h-5" />
                    </div>
                    <h3 className="text-sm font-bold uppercase tracking-wider text-white">
                      MESSAGE DISPATCHED
                    </h3>
                    <p className="text-xs text-neutral-300 max-w-sm mx-auto leading-relaxed">
                      Thank you. Your inquiry has been received. Our concierge team will reply to your email within 2 hours.
                    </p>
                    <button
                      type="button"
                      onClick={() => setIsSubmitted(false)}
                      className="inline-block text-xs font-mono uppercase tracking-widest text-white underline pt-1 hover:text-neutral-300"
                    >
                      Send Another Message
                    </button>
                  </motion.div>
                ) : (
                  <form onSubmit={handleSubmit} className="space-y-3.5">
                    {/* Name & Email Row */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label className="text-[10px] font-mono uppercase tracking-wider text-neutral-400 block">
                          Full Name *
                        </label>
                        <input
                          type="text"
                          required
                          value={formData.name}
                          onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                          placeholder="e.g. Om Pandya"
                          className="w-full px-3 py-2 bg-black/50 border border-white/10 text-xs sm:text-sm text-white placeholder-neutral-600 focus:outline-none focus:border-white transition-colors"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] font-mono uppercase tracking-wider text-neutral-400 block">
                          Email Address *
                        </label>
                        <input
                          type="email"
                          required
                          value={formData.email}
                          onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                          placeholder="you@domain.com"
                          className="w-full px-3 py-2 bg-black/50 border border-white/10 text-xs sm:text-sm text-white placeholder-neutral-600 focus:outline-none focus:border-white transition-colors"
                        />
                      </div>
                    </div>

                    {/* Phone & Order ID Row */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <label className="text-[10px] font-mono uppercase tracking-wider text-neutral-400 block">
                          Phone (Optional)
                        </label>
                        <input
                          type="tel"
                          value={formData.phone}
                          onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                          placeholder="+91 98765 00000"
                          className="w-full px-3 py-2 bg-black/50 border border-white/10 text-xs sm:text-sm text-white placeholder-neutral-600 focus:outline-none focus:border-white transition-colors"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="text-[10px] font-mono uppercase tracking-wider text-neutral-400 block">
                          Order # (Optional)
                        </label>
                        <input
                          type="text"
                          value={formData.orderId}
                          onChange={(e) => setFormData({ ...formData, orderId: e.target.value })}
                          placeholder="#ORD-XXXX"
                          className="w-full px-3 py-2 bg-black/50 border border-white/10 text-xs sm:text-sm text-white placeholder-neutral-600 focus:outline-none focus:border-white transition-colors"
                        />
                      </div>
                    </div>

                    {/* Message Box */}
                    <div className="space-y-1">
                      <label className="text-[10px] font-mono uppercase tracking-wider text-neutral-400 block">
                        Message *
                      </label>
                      <textarea
                        required
                        rows={3}
                        value={formData.message}
                        onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                        placeholder="Tell us what you need help with..."
                        className="w-full px-3 py-2 bg-black/50 border border-white/10 text-xs sm:text-sm text-white placeholder-neutral-600 focus:outline-none focus:border-white transition-colors resize-none"
                      />
                    </div>

                    {/* Submit Button */}
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="w-full inline-flex items-center justify-center space-x-2 bg-white text-black hover:bg-neutral-200 py-3 text-xs font-bold uppercase tracking-widest transition-colors disabled:opacity-50"
                    >
                      {isSubmitting ? (
                        <>
                          <div className="w-3.5 h-3.5 border-2 border-black border-t-transparent rounded-full animate-spin" />
                          <span>DISPATCHING...</span>
                        </>
                      ) : (
                        <>
                          <span>DISPATCH MESSAGE</span>
                          <Send className="w-3.5 h-3.5" />
                        </>
                      )}
                    </button>
                  </form>
                )}
              </AnimatePresence>

            </div>
          </div>

        </div>

      </div>
    </div>
  );
}
