'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function ResultsRedirectPage() {
  const router = useRouter();
  useEffect(() => {
    router.replace('/pre-purchase');
  }, [router]);
  return null;
}
