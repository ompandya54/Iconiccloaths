import { NextResponse } from 'next/server';
import mongoose from 'mongoose';
import connectToDatabase from '@/lib/db';

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const waitlistSchema = new mongoose.Schema(
  {
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    source: { type: String, default: 'coming-soon' },
  },
  { timestamps: true }
);

const Waitlist = mongoose.models.Waitlist || mongoose.model('Waitlist', waitlistSchema);

/**
 * Early-access email capture for the Coming Soon page.
 * Persists to MongoDB when MONGODB_URI is configured, and succeeds gracefully otherwise.
 */
export async function POST(request) {
  try {
    const body = await request.json().catch(() => ({}));
    const email = typeof body?.email === 'string' ? body.email.trim().toLowerCase() : '';

    if (!EMAIL_RE.test(email)) {
      return NextResponse.json({ ok: false, message: 'Please enter a valid email address.' }, { status: 400 });
    }

    if (process.env.MONGODB_URI) {
      const conn = await connectToDatabase();
      if (conn) {
        await Waitlist.updateOne({ email }, { $setOnInsert: { email, source: 'coming-soon' } }, { upsert: true });
      }
    }

    return NextResponse.json({ ok: true, message: "You're on the early-access list." });
  } catch (err) {
    console.error('Waitlist signup error:', err);
    return NextResponse.json({ ok: false, message: 'Unable to save right now. Please try again.' }, { status: 500 });
  }
}
