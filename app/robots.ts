import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  const baseUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://devblog.kr';

  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        // 태그 목록의 2쪽 이후는 수집 대상에서 뺀다 — 크롤러가 캐시에 없는 쪽을 몰아서 요청하면
        // Workers 무료 플랜 CPU 한도 초과(1102)가 난다. 검색 유입은 태그 첫 쪽이 받는다.
        disallow: ['/admin/', '/tags/*/page/'],
      },
    ],
    sitemap: `${baseUrl}/sitemap.xml`,
  };
}
