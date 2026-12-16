'use client';

import { useEffect } from 'react';
import { usePathname } from 'next/navigation';
import { readAnalyticsConsent } from '@/lib/analytics-consent';

export default function LiveTracker() {
  const pathname = usePathname();

  useEffect(() => {
    const pingTracker = () => {
      // Private pages set this flag before analytics can send their address.
      if (
        (window as unknown as { __tomatoPrivate?: boolean }).__tomatoPrivate ||
        document.visibilityState !== 'visible' ||
        readAnalyticsConsent(document.cookie) !== 'accepted'
      ) return;
      fetch('/api/track', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          path: pathname || window.location.pathname,
          // userEmail can be added here if you get it from a global state/session
        }),
      }).catch(() => {});
    };

    pingTracker();
    const interval = setInterval(pingTracker, 5 * 60 * 1000);
    document.addEventListener('visibilitychange', pingTracker);

    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', pingTracker);
    };
  }, [pathname]);

  return null;
}
