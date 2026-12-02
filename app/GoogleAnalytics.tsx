import Script from 'next/script';
import { AnalyticsEvents } from '@/components/analytics';

/** GA4 태그 로드 — 초기화와 이벤트 전송은 lib/gtag.ts, 클릭 수집은 AnalyticsEvents */
export function GoogleAnalytics() {
  const gaId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID;

  if (!gaId) {
    return null;
  }

  return (
    <>
      <Script src={`https://www.googletagmanager.com/gtag/js?id=${gaId}`} strategy="afterInteractive" />
      <AnalyticsEvents />
    </>
  );
}
