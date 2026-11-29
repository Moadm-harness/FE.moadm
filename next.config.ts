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
  // FE issue #3: these URLs carry a login token or an OAuth request id; don't send them as Referer.
  async headers() {
    const noReferrer = [{ key: "Referrer-Policy", value: "no-referrer" }];
    return [
      { source: "/verify-email", headers: noReferrer },
      { source: "/oauth/consent", headers: noReferrer },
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
