import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  // These used to be separate pages; their content now lives in landing sections.
  async redirects() {
    return [
      { source: "/service", destination: "/#service", permanent: false },
      { source: "/why", destination: "/#why", permanent: false },
      { source: "/pricing", destination: "/#pricing", permanent: false },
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
