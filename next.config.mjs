import { withSentryConfig } from '@sentry/nextjs/config';

const isDev = process.env.NODE_ENV !== 'production';

// CSP scoped to the origins the app actually uses:
//  - Supabase (REST + realtime wss + storage images)
//  - Google Fonts (Material Symbols stylesheet + gstatic woff2)
//  - Stripe (js.stripe.com) — ready for the July 17 paywall merge
// Anthropic and AssemblyAI are server-side only, so no browser origin needed.
// 'unsafe-inline' scripts remain (Next injects inline bootstrap without a
// nonce); 'unsafe-eval' is dev-only (react-refresh). Nonce-based hardening is
// a documented follow-up in SECURITY-AUDIT.md.
const csp = [
  `default-src 'self'`,
  `script-src 'self' 'unsafe-inline'${isDev ? " 'unsafe-eval'" : ''} https://js.stripe.com https://cdn.plaid.com`,
  `style-src 'self' 'unsafe-inline' https://fonts.googleapis.com`,
  `font-src 'self' https://fonts.gstatic.com`,
  `img-src 'self' data: blob: https://*.supabase.co`,
  // Stripe.js (July 17 paywall) calls api.stripe.com and posts telemetry to
  // r./m.stripe.com — all XHR/fetch, so they must be in connect-src, not just
  // script-src/frame-src. Without these, Stripe.js fails silently in-browser.
  // Sentry (error reports): its US ingest host only.
  `connect-src 'self' https://*.supabase.co wss://*.supabase.co https://api.stripe.com https://r.stripe.com https://m.stripe.com https://*.ingest.us.sentry.io`,
  `frame-src https://js.stripe.com https://*.stripe.com https://cdn.plaid.com`,
  `frame-ancestors 'none'`,
  `base-uri 'self'`,
  `form-action 'self'`,
  `object-src 'none'`,
].join('; ');

/** @type {import('next').NextConfig} */
const nextConfig = {
  reactStrictMode: true,
  // Next 14 only loads src/instrumentation.ts with this on. Without it Sentry's
  // server and middleware init never ran (0 events ever, found Dec 15 2026).
  experimental: { instrumentationHook: true },
  // Legal documents (privacy-policy.md / terms-of-service.md) are imported as
  // raw strings and rendered by src/components/Markdown.tsx. Runs in dev and
  // prod builds identically, so the .md is always bundled — no fs/tracing.
  webpack: (config) => {
    config.module.rules.push({ test: /\.md$/, type: 'asset/source' });
    return config;
  },
  headers: async () => [
    {
      source: '/(.*)',
      headers: [
        { key: 'Content-Security-Policy', value: csp },
        { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains; preload' },
        { key: 'X-Frame-Options', value: 'DENY' },
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
        // camera=(self): the in-app receipt camera (components/camera/
        // ReceiptCamera.tsx) calls getUserMedia on our own origin. An empty
        // camera=() allowlist blocks it in every engine, own origin included,
        // so the attribute must name 'self' for the same-origin screen to
        // work. Nothing is granted to third parties: iframes still can't use
        // the camera (the value is not *), and the screen is behind
        // NEXT_PUBLIC_IN_APP_CAMERA until that is turned on.
        { key: 'Permissions-Policy', value: 'camera=(self), geolocation=(), microphone=(self)' },
      ],
    },
  ],
};
// Sentry wraps the build. Source maps upload only when SENTRY_AUTH_TOKEN is
// set in Vercel (then they are deleted from the public build); without it the
// build is unchanged apart from the SDK.
export default withSentryConfig(nextConfig, {
  org: 'on-it',
  project: 'on-it-web',
  silent: !process.env.CI,
  telemetry: false,
  sourcemaps: { disable: !process.env.SENTRY_AUTH_TOKEN, deleteSourcemapsAfterUpload: true },
});
