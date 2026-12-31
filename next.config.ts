import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // Asked for with the picture's own version in the address, so a changed one is a new address.
  async headers() {
    return [
      { source: "/previews/:path*", headers: [{ key: "Cache-Control", value: "public, max-age=31536000, immutable" }] },
    ];
  },
  // Components that moved, so old links keep working.
  async redirects() {
    return [
      {
        source: "/component/backgrounds/ascii-clouds",
        destination: "/component/banners/ascii-clouds",
        permanent: true,
      },
      { source: "/component/backgrounds", destination: "/background", permanent: true },
      {
        source: "/component/backgrounds/koi-pond",
        destination: "/background/pixel-art",
        permanent: true,
      },
      {
        source: "/component/sections/unfolding-ring",
        destination: "/section/hero/unfolding-ring",
        permanent: true,
      },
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
