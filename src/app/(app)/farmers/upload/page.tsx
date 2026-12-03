'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function FarmersUploadRedirectPage() {
  const router = useRouter();
  useEffect(() => {
    router.replace('/shipments/import');
  }, [router]);
  return null;
}
