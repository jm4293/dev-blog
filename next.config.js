/** @type {import('next').NextConfig} */

const isDev = process.env.NODE_ENV === 'development';

// CSP — 허용 출처: 자체 + Supabase(API/실시간) + GA/GTM. 외부 로고 이미지는 next/image가 same-origin으로 프록시함
const contentSecurityPolicy = [
  `default-src 'self'`,
  // 'unsafe-inline': 테마 초기화 인라인 스크립트·GTM 스니펫·JSON-LD 때문에 필요. dev는 HMR용 'unsafe-eval' 추가
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ''} https://www.googletagmanager.com https://www.google-analytics.com`,
  `style-src 'self' 'unsafe-inline'`,
  `img-src 'self' data: blob: https://www.googletagmanager.com https://*.google-analytics.com`,
  `font-src 'self' data:`,
  `connect-src 'self' https://*.supabase.co wss://*.supabase.co https://www.googletagmanager.com https://*.google-analytics.com https://*.analytics.google.com`,
  `frame-src https://www.googletagmanager.com`,
  `frame-ancestors 'none'`,
  `base-uri 'self'`,
  `form-action 'self'`,
  `object-src 'none'`,
  `worker-src 'self' blob:`,
  `manifest-src 'self'`,
].join('; ');

const securityHeaders = [
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=()' },
  { key: 'Content-Security-Policy', value: contentSecurityPolicy },
];

const nextConfig = {
  reactStrictMode: false,
  compress: true,
  poweredByHeader: false,
  generateEtags: true,
  // Image optimization
  images: {
    formats: ['image/avif', 'image/webp'],
    deviceSizes: [640, 750, 828, 1080, 1200, 1920, 2048, 3840],
    imageSizes: [16, 32, 48, 64, 96, 128, 256, 384],
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'avatars.githubusercontent.com',
        pathname: '/u/**',
      },
    ],
  },
  // Barrel file import optimization
  experimental: {
    optimizePackageImports: ['lucide-react'],
  },
  async redirects() {
    return [
      // www는 대표 주소(devblog.kr)로 통일 — 같은 내용이 두 주소로 색인되는 것을 막는다
      {
        source: '/:path*',
        has: [{ type: 'host', value: 'www.devblog.kr' }],
        destination: 'https://devblog.kr/:path*',
        statusCode: 301,
      },
      // 루트는 /posts로 통일 (기존 proxy.ts의 301을 라우팅 단계로 옮김 — 미들웨어 실행 없이 처리)
      { source: '/', destination: '/posts', statusCode: 301 },
      // 로그인은 별도 페이지가 아니라 모달 — 옛 주소는 모달이 열리는 주소로 보낸다 (?redirect= 는 그대로 전달됨)
      { source: '/auth/login', destination: '/posts?login=1', permanent: false },
    ];
  },
  async rewrites() {
    return [
      // OG 이미지를 정적 PNG로 바꾸면서 주소에 .png가 붙었다 — 이미 공유된 링크의 옛 주소도 계속 응답
      { source: '/opengraph-image', destination: '/opengraph-image.png' },
      { source: '/twitter-image', destination: '/twitter-image.png' },
    ];
  },
  async headers() {
    return [
      {
        source: '/(.*)',
        headers: securityHeaders,
      },
    ];
  },
};

module.exports = nextConfig;
