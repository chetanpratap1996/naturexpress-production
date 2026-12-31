import type { Metadata } from 'next';
import SharkShell from '@/components/shark/SharkShell';

export const metadata: Metadata = {
  title: 'Shark Certification EUDR Hub · Interactive Preview',
  description:
    'Private interactive preview for Shark Certification Pvt. Ltd. featuring illustrative EUDR compliance sample data.',
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: {
      index: false,
      follow: false,
    },
  },
};

export default function SharkLayout({ children }: { children: React.ReactNode }) {
  return <SharkShell>{children}</SharkShell>;
}
