import type { Metadata } from 'next';
import { LocalizedEudrLander } from '@/components/intl/LocalizedEudrLander';
import { INTL_LANDER_COPY } from '@/lib/intlLanderContent';
import { LOCALE_ALTERNATES, SITE_URL } from '@/lib/intlConfig';

const copy = INTL_LANDER_COPY.nl;

export const metadata: Metadata = {
  title: copy.metaTitle,
  description: copy.metaDescription,
  keywords: copy.keywords,
  alternates: {
    canonical: `${SITE_URL}/nl`,
    languages: LOCALE_ALTERNATES.languages,
  },
  openGraph: {
    type: 'website',
    locale: copy.ogLocale,
    url: `${SITE_URL}/nl`,
    title: copy.metaTitle,
    description: copy.metaDescription,
  },
};

export default function DutchEudrLanderPage() {
  return <LocalizedEudrLander copy={copy} />;
}
