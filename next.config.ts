import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  experimental: {
    agentUpgrade: "security",
  },
  images: {
    remotePatterns: [{ protocol: "https", hostname: "nmsalmanac.com", pathname: "/planets/**" }],
  },
  async redirects() {
    return [
      { source: "/stazioni", destination: "/stations", permanent: true },
      { source: "/utenti", destination: "/users", permanent: true },
    ];
  },
  async headers() {
    // Public files are revalidated at every visit by default. Fonts and glyphs practically never change: rename a file
    // to replace it, otherwise browsers keep the old one for up to a month.
    const longCache = [{ key: "Cache-Control", value: "public, max-age=2592000, stale-while-revalidate=86400" }];
    return [
      { source: "/fonts/:file*", headers: longCache },
      { source: "/glyphs/:file*", headers: longCache },
      {
        source: "/taxi-push-sw.js",
        headers: [
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
          { key: "X-Content-Type-Options", value: "nosniff" },
        ],
      },
    ];
  },
};

export default nextConfig;
