import type { Metadata } from 'next';

const BASE_URL = 'https://eudr.naturexpress.in';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ token: string }>;
}): Promise<Metadata> {
  const { token } = await params;
  const isDemo = token === 'demo' || token === 'demo-eudr-passport-2026';

  if (isDemo) {
    return {
      title: 'Sample EUDR Traceability Passport (Coffee · India → EU)',
      description:
        'Interactive sample EUDR traceability and due-diligence evidence passport for Indian shade-grown coffee exports to the EU. Download valid TRACES NT GeoJSON, GS1 JSON-LD, and Audit Dossier PDF.',
      alternates: {
        canonical: `${BASE_URL}/passport/demo`,
      },
      robots: {
        index: true,
        follow: true,
      },
      openGraph: {
        type: 'website',
        url: `${BASE_URL}/passport/demo`,
        title: 'Sample EUDR Traceability Passport | NatureXpress',
        description:
          'Preview a buyer-verifiable EUDR traceability evidence passport for Indian coffee exports (HS 0901.11).',
        images: [{ url: `${BASE_URL}/images/og-image.png`, width: 1200, height: 630 }],
      },
    };
  }

  return {
    title: 'EUDR Traceability Passport',
    description: 'Private shipment-level EUDR traceability and due-diligence evidence record.',
    robots: {
      index: false,
      follow: false,
    },
  };
}

export default function PassportTokenLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return children;
}
