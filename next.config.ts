import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // don't announce the framework in every response
  poweredByHeader: false,
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  images: {
    // AVIF first (smallest), WebP fallback; browsers without either get the original.
    formats: ["image/avif", "image/webp"],
    // Optimised images are re-generated at most monthly (default is 4 hours).
    minimumCacheTTL: 2678400,
    // `next dev` only: some Indian mobile and broadband networks reach IPv4 sites through an IPv6 address
    // (64:ff9b::…) that Next.js takes for a private one, so Sanity photos fail with a 400. The live site
    // keeps the check on.
    dangerouslyAllowLocalIP: process.env.NODE_ENV === "development",
    remotePatterns: [
      {
        protocol: "https",
        hostname: "cdn.sanity.io",
        pathname: "/images/**",
      },
    ],
  },
  async redirects() {
    // The Healthcare (Our Offerings) pages were removed; old links land on the portfolio table.
    return [
      { source: "/our-offerings", destination: "/profile#portfolio", permanent: true },
      { source: "/our-offerings/:path*", destination: "/profile#portfolio", permanent: true },
      // The separate Ahmedabad page was folded into Our Presence.
      { source: "/our-presence/ahmedabad", destination: "/our-presence#ahmedabad", permanent: true },
      // Product URLs first published with a spelling mistake (see RENAMED_SLUGS in lib/catalogue.ts).
      { source: "/products/revgel", destination: "/products/revogel", statusCode: 301 },
      { source: "/products/revfresh", destination: "/products/revofresh", statusCode: 301 },
      // Easy misspellings of the plain-text versions for AI assistants (see lib/llms.ts).
      { source: "/llm.txt", destination: "/llms.txt", permanent: true },
      { source: "/llm-full.txt", destination: "/llms-full.txt", permanent: true },
      { source: "/llm.full.txt", destination: "/llms-full.txt", permanent: true },
      { source: "/llms.full.txt", destination: "/llms-full.txt", permanent: true },
    ];
  },
  async headers() {
    // Files in /public aren't content-hashed, so cache for a week and revalidate in the background
    // instead of marking them immutable — a replaced photo still shows up within days.
    const week = "public, max-age=604800, stale-while-revalidate=2592000";
    // Browser protections on every page: no MIME sniffing, no framing by other sites, no full URLs
    // leaked to other sites, and no camera/microphone/location access. (Vercel adds HSTS itself.)
    const security = [
      { key: "X-Content-Type-Options", value: "nosniff" },
      { key: "X-Frame-Options", value: "SAMEORIGIN" },
      { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
      { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), browsing-topics=()" },
    ];
    return [
      { source: "/:path*", headers: security },
      { source: "/images/:path*", headers: [{ key: "Cache-Control", value: week }] },
      { source: "/videos/:path*", headers: [{ key: "Cache-Control", value: week }] },
      { source: "/logo.png", headers: [{ key: "Cache-Control", value: week }] },
    ];
  },
};

export default nextConfig;
