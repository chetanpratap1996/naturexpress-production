'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function SatelliteRedirectPage() {
  const router = useRouter();
  useEffect(() => {
    router.replace('/farmers');
  }, [router]);
  return null;
}
