import type { NextConfig } from "next";
import withPWAInit from "next-pwa";

const withPWA = withPWAInit({
  dest: "public",
  disable: process.env.NODE_ENV === "development",
  register: true,
  skipWaiting: true,
  workbox: {
    // App shell: CacheFirst (via precache + navigateFallback)
    navigateFallback: "/",
    runtimeCaching: [
      {
        // API calls: NetworkFirst with 3s timeout -> fallback to cache
        urlPattern: /\/rest\/v1\/.*/,
        handler: "NetworkFirst",
        options: {
          networkTimeoutSeconds: 3,
          cacheName: "api-cache",
        },
      },
      {
        // Menu data: StaleWhileRevalidate (5 min TTL)
        urlPattern: /\/rest\/v1\/menu_items.*/,
        handler: "StaleWhileRevalidate",
        options: {
          cacheName: "menu-cache",
          expiration: { maxEntries: 100, maxAgeSeconds: 300 },
        },
      },
    ],
  },
});

const nextConfig: NextConfig = {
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
};

export default withPWA(nextConfig as any);
