import type { Metadata } from 'next';
import ContactClient from './ContactClient';

export const metadata: Metadata = {
  title: 'Contact Us — NatureXpress EUDR',
  description:
    'Get in touch with the NatureXpress EUDR team. Questions about EUDR compliance, satellite verification, pricing, or your account — we respond within 24 hours.',
  openGraph: {
    title: 'Contact NatureXpress EUDR — We\'re Here to Help',
    description:
      'Reach our EUDR compliance experts by email, phone, or contact form. Support for Indian coffee, cocoa, and soy exporters navigating EU deforestation regulations.',
    url: 'https://eudr.naturexpress.in/contact',
    siteName: 'NatureXpress EUDR',
    locale: 'en_IN',
    type: 'website',
    images: [{ url: 'https://eudr.naturexpress.in/images/og-image.png', width: 1200, height: 630, alt: 'Contact NatureXpress EUDR' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Contact NatureXpress EUDR',
    description: 'Questions about EUDR compliance? Our experts respond within 24 hours.',
    images: ['https://eudr.naturexpress.in/images/og-image.png'],
  },
  alternates: { canonical: 'https://eudr.naturexpress.in/contact' },
};

export default function ContactPage() {
  return <ContactClient />;
}
