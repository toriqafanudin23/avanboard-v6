import { inject, track } from '@vercel/analytics';
import type { AnalyticsEvent } from './events';
import { scrubUrl } from './scrubUrl';

/** Dipanggil sekali setelah halaman interaktif. Skrip dilayani dari asal sendiri. */
export function initAnalytics(): void {
  inject({
    beforeSend: (event) => ({ ...event, url: scrubUrl(event.url) }),
  });
}

/** Satu-satunya pintu peristiwa kustom; tanpa properti. */
export function trackEvent(name: AnalyticsEvent): void {
  track(name);
}
