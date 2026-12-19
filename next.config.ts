import createNextIntlPlugin from 'next-intl/plugin';
import type { NextConfig } from 'next';

const withNextIntl = createNextIntlPlugin();

const chatServiceUrl = (process.env.CHAT_SERVICE_URL || '').replace(/\/+$/, '');
const isProd = process.env.NODE_ENV === 'production';
// Only emit HTTPS-only headers when the site is actually served over HTTPS.
// Otherwise `upgrade-insecure-requests` makes browsers try to load CSS/JS over HTTPS on an HTTP deployment.
const httpsEnabled = process.env.ENABLE_HTTPS === 'true';

const contentSecurityPolicy = [
    "default-src 'self'",
    `script-src 'self' 'unsafe-inline'${isProd ? '' : " 'unsafe-eval'"} https://pagead2.googlesyndication.com https://*.googlesyndication.com https://*.googleadservices.com https://googleads.g.doubleclick.net https://matomo.wisdomitc.com https://challenges.cloudflare.com`,
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob: https://images.unsplash.com https://*.googlesyndication.com https://*.doubleclick.net https://pagead2.googlesyndication.com https://matomo.wisdomitc.com",
    "font-src 'self' data:",
    "connect-src 'self' https://matomo.wisdomitc.com https://pagead2.googlesyndication.com https://*.googlesyndication.com https://*.doubleclick.net https://challenges.cloudflare.com",
    "frame-src 'self' https://googleads.g.doubleclick.net https://*.googlesyndication.com https://ditu.amap.com https://challenges.cloudflare.com",
    "frame-ancestors 'self'",
    "base-uri 'self'",
    "form-action 'self'",
    "object-src 'none'",
    ...(httpsEnabled ? ['upgrade-insecure-requests'] : []),
].join('; ');

const securityHeaders = [
    { key: 'X-Content-Type-Options', value: 'nosniff' },
    { key: 'X-Frame-Options', value: 'SAMEORIGIN' },
    { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
    { key: 'Permissions-Policy', value: 'camera=(), microphone=(self), geolocation=()' },
    { key: 'Content-Security-Policy', value: contentSecurityPolicy },
    { key: 'Cross-Origin-Opener-Policy', value: 'same-origin-allow-popups' },
    ...(httpsEnabled
        ? [{ key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' }]
        : []),
];

const nextConfig: NextConfig = {
    output: 'standalone',

    // 性能优化
    poweredByHeader: false,
    compress: true,

    // 图片优化
    images: {
        formats: ['image/avif', 'image/webp'],
        minimumCacheTTL: 60 * 60 * 24, // 24小时缓存
        // Production servers behind a transparent proxy (e.g. Clash fake-IP 198.18.x.x)
        // resolve allowlisted upstreams to private IPs; remotePatterns still restricts hosts.
        dangerouslyAllowLocalIP: true,
        remotePatterns: [
            {
                protocol: 'https',
                hostname: 'images.unsplash.com',
            },
        ],
    },

    // 反向代理 AI 客服服务（仅当配置了 CHAT_SERVICE_URL 时启用）
    async rewrites() {
        if (!chatServiceUrl) return [];
        return [
            {
                source: '/chat/:path*',
                destination: `${chatServiceUrl}/chat/:path*`,
            },
        ];
    },

    // HTTP headers 优化
    async headers() {
        return [
            {
                source: '/(.*)',
                headers: securityHeaders,
            },
        ];
    },
};

export default withNextIntl(nextConfig);
