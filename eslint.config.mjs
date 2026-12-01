import nextConfig from 'eslint-config-next/core-web-vitals';

/** @type {import('eslint').Linter.Config[]} */
const config = [
  // Cloudflare(OpenNext) 빌드 산출물
  { ignores: ['.open-next/**', '.wrangler/**'] },
  ...nextConfig,
  {
    rules: {
      'react/display-name': 'off',
      '@next/next/no-html-link-for-pages': 'off',
    },
  },
];

export default config;
