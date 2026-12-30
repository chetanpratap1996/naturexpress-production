import type { Metadata } from 'next';
import { LocalizedEudrLander } from '@/components/intl/LocalizedEudrLander';
import { INTL_LANDER_COPY } from '@/lib/intlLanderContent';
import { LOCALE_ALTERNATES, SITE_URL } from '@/lib/intlConfig';

const copy = INTL_LANDER_COPY.it;

export const metadata: Metadata = {
  title: copy.metaTitle,
  description: copy.metaDescription,
  keywords: copy.keywords,
  alternates: {
    canonical: `${SITE_URL}/it`,
    languages: LOCALE_ALTERNATES.languages,
  },
  openGraph: {
    type: 'website',
    locale: copy.ogLocale,
    url: `${SITE_URL}/it`,
    title: copy.metaTitle,
    description: copy.metaDescription,
  },
};

export default function ItalianEudrLanderPage() {
  return <LocalizedEudrLander copy={copy} />;
}
