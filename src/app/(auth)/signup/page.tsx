import type { Metadata } from 'next';
import SignupForm from './SignupForm';

export const metadata: Metadata = {
  title: 'Create free account — NatureXpress EUDR',
  description: 'Sign up free for NatureXpress EUDR. Generate EUDR-compliant due diligence statements for coffee, cocoa, soy, and timber exports. Complimentary 5-plot satellite check — no credit card needed.',
  openGraph: {
    title: 'Create free account — NatureXpress EUDR',
    description: 'Generate EUDR-compliant due diligence statements for spice and coffee exports. Free plan, no credit card required.',
    siteName: 'NatureXpress EUDR',
    type: 'website',
    images: [{ url: '/images/og-default.png', width: 1200, height: 630, alt: 'NatureXpress EUDR' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Create free account — NatureXpress EUDR',
    description: 'Generate EUDR-compliant due diligence statements for spice and coffee exports. Free plan, no credit card required.',
    images: ['/images/og-default.png'],
  },
};

export default function SignupPage() {
  return <SignupForm />;
}
