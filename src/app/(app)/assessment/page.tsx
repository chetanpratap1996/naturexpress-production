'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function AssessmentRedirectPage() {
  const router = useRouter();
  useEffect(() => {
    router.replace('/pre-purchase');
  }, [router]);
  return null;
}
