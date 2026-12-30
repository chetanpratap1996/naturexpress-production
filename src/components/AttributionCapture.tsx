'use client';

import { useEffect } from 'react';
import { captureAttributionFromUrl } from '@/lib/utmAttribution';

/**
 * Mounts once in the root layout to capture anonymous UTM attribution
 * (e.g. from EU Buyer Compliance Passport web/PDF links) into sessionStorage.
 */
export default function AttributionCapture() {
  useEffect(() => {
    captureAttributionFromUrl();
  }, []);

  return null;
}
