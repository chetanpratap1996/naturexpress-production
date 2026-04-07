import type { Metadata } from 'next';
import LoginForm from './LoginForm';

export const metadata: Metadata = {
  title: 'Sign in — NatureXpress EUDR',
  description: 'Sign in to your NatureXpress EUDR compliance account. Manage due diligence statements for spice and coffee exports to Europe.',
  robots: { index: false, follow: false },
  openGraph: {
    title: 'Sign in — NatureXpress EUDR',
    description: 'Sign in to your NatureXpress EUDR compliance account.',
    siteName: 'NatureXpress EUDR',
    type: 'website',
    images: [{ url: '/images/og-default.png', width: 1200, height: 630, alt: 'NatureXpress EUDR' }],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Sign in — NatureXpress EUDR',
    description: 'Sign in to your NatureXpress EUDR compliance account.',
    images: ['/images/og-default.png'],
  },
};

export default function LoginPage() {
  return <LoginForm />;
}
