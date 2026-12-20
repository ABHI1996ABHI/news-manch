import type { NextConfig } from "next";
import { legacyRedirects } from "./src/config/legacy-redirects";

const isDev = process.env.NODE_ENV !== "production";

/**
 * Content Security Policy.
 * - scripts: self + inline (Next.js bootstrap) + Google sign-in helper.
 * - connect: Firebase Auth / Firestore / token endpoints.
 * - frames: Firebase auth handler (Google popup) and allowed video embeds.
 * - images: any https source (articles may embed remote images).
 * - media: uploaded story videos, served from Firebase Storage.
 */
const csp = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline' https://apis.google.com${isDev ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob: https:",
  "font-src 'self' data:",
  "media-src 'self' blob: https://firebasestorage.googleapis.com",
  `connect-src 'self' https://*.googleapis.com https://*.firebaseio.com https://*.firebaseapp.com${isDev ? " http://127.0.0.1:* ws://localhost:* ws://127.0.0.1:*" : ""}`,
  "frame-src https://*.firebaseapp.com https://accounts.google.com https://www.youtube-nocookie.com https://www.youtube.com https://player.vimeo.com https://www.instagram.com https://platform.twitter.com",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
  ...(isDev ? [] : ["upgrade-insecure-requests"]),
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: csp },
  { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "X-Frame-Options", value: "DENY" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  // Google sign-in popups need to talk back to the opener.
  { key: "Cross-Origin-Opener-Policy", value: "same-origin-allow-popups" },
  {
    key: "Permissions-Policy",
    value: "camera=(), microphone=(), geolocation=(), payment=(), usb=()",
  },
];

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  poweredByHeader: false,
  images: {
    // SVGs can carry scripts: serve optimized images as downloads inside a
    // script-less sandbox so a malicious SVG can never execute on our origin.
    dangerouslyAllowSVG: true,
    contentDispositionType: "attachment",
    contentSecurityPolicy: "default-src 'self'; script-src 'none'; sandbox;",
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**",
      },
    ],
  },
  // Old WordPress addresses (see src/config/legacy-redirects.ts).
  async redirects() {
    return legacyRedirects;
  },
  async headers() {
    // The loader's two images must show instantly on a slow connection, so
    // browsers keep them for a week instead of re-checking each time.
    const keepAWeek = [{ key: "Cache-Control", value: "public, max-age=604800, stale-while-revalidate=86400" }];
    return [
      { source: "/:path*", headers: securityHeaders },
      { source: "/brand/logo-loader.webp", headers: keepAWeek },
      { source: "/icons/icon-192.png", headers: keepAWeek },
    ];
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
