'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function UpgradeRedirectPage() {
  const router = useRouter();

  useEffect(() => {
    router.replace('/plans');
  }, [router]);

  return (
    <div style={{ minHeight: '60vh', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#475569', fontSize: 14 }}>
      Redirecting to subscription plans...
    </div>
  );
}
