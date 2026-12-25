import type { NextConfig } from "next";

const isHttpsPublic = (process.env.PUBLIC_ADDRESS ?? "").startsWith("https://");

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
  headers() {
    if (!isHttpsPublic) {
      return Promise.resolve([]);
    }
    return Promise.resolve([
      {
        source: "/:path*",
        headers: [
          {
            key: "Strict-Transport-Security",
            value: "max-age=63072000; includeSubDomains; preload",
          },
        ],
      },
    ]);
  },
};

export default nextConfig;
