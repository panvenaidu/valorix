import type { NextConfig } from 'next';

const security = [
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Permissions-Policy', value: 'camera=(), microphone=(), geolocation=(), payment=(), usb=(), interest-cohort=()' },
  { key: 'Content-Security-Policy', value: "frame-ancestors 'none'; base-uri 'self'; object-src 'none'; form-action 'self'; upgrade-insecure-requests" },
];

// Files in /public keep their names when they change, so they are cached for a week, not forever.
const weekCache = [{ key: 'Cache-Control', value: 'public, max-age=604800, stale-while-revalidate=86400' }];

// Pages under app/catalog/agents, maps and so on are made ahead of time and cannot read a query.
// With one of these in the address, the version that reads it answers instead.
const READS = ['role', 'endpoint', 'language', 'q', 'page', 'source', 'tier', 'isPlayableCharacter'];
const BUILT = 'agents|maps|weapons|ceremonies|contracts|gamemodes';

const nextConfig: NextConfig = {
  poweredByHeader: false,
  async headers() {
    return [
      { source: '/:path*', headers: security },
      { source: '/dashboard/:file*', headers: weekCache },
      { source: '/spotlight/:file*', headers: weekCache },
      { source: '/catalog/:file(.*\\.webp)', headers: weekCache },
      { source: '/art/:file*', headers: [{ key: 'Cache-Control', value: 'public, max-age=2592000, stale-while-revalidate=86400' }] },
      { source: '/fonts/:file*', headers: [{ key: 'Cache-Control', value: 'public, max-age=31536000, immutable' }] },
      { source: '/sw.js', headers: [{ key: 'Cache-Control', value: 'no-cache' }] },
    ];
  },
  async rewrites() {
    return {
      beforeFiles: READS.flatMap((key) => [
        { source: `/catalog/:category(${BUILT})`, has: [{ type: 'query' as const, key }], destination: '/browse/:category' },
        { source: `/catalog/:category(${BUILT})/:id`, has: [{ type: 'query' as const, key }], destination: '/browse/:category/:id' },
      ]),
      afterFiles: [],
      fallback: [],
    };
  },
  async redirects() {
    return [{ source: '/vision', destination: '/performance', statusCode: 301 }];
  },
};

export default nextConfig;
