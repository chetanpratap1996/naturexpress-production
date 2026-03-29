import type { Metadata } from 'next';
import AboutClient from './AboutClient';

export const metadata: Metadata = {
  title: 'About Us — NatureXpress EUDR',
  description:
    'Meet the team behind NatureXpress EUDR — India\'s leading platform for satellite-verified EUDR compliance. Built to help Indian coffee, cocoa, and soy exporters trade freely in the EU.',
  openGraph: {
    title: 'About NatureXpress EUDR — Our Mission & Team',
    description:
      'India\'s leading EUDR compliance platform. Satellite-verified DDS generation for coffee, cocoa, and soy exporters. Learn about our mission and the team behind NatureXpress.',
    url: 'https://eudr.naturexpress.in/about',
    images: [{ url: 'https://eudr.naturexpress.in/images/og-image.png', width: 1200, height: 630, alt: 'About NatureXpress EUDR' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'About NatureXpress EUDR',
    description: 'India\'s leading EUDR compliance platform for coffee, cocoa, and soy exporters.',
    images: ['https://eudr.naturexpress.in/images/og-image.png'],
  },
  alternates: { canonical: 'https://eudr.naturexpress.in/about' },
};

export default function AboutPage() {
  return <AboutClient />;
}
