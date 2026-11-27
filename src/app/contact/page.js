import ContactClient from './ContactClient';

export const metadata = {
  title: 'Contact Concierge | ICONIC — Luxury Heavyweight Streetwear',
  description:
    'Reach out to the ICONIC atelier team for order tracking, size consultations, returns, and wholesale inquiries. We respond within 2-4 hours.',
  openGraph: {
    title: 'Contact ICONIC Concierge',
    description:
      'Direct line to the ICONIC atelier. Size guidance, order support, and limited drop inquiries.',
  },
};

export default function ContactPage() {
  return <ContactClient />;
}
