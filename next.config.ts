import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    agentUpgrade: "security",
    inlineCss: true,
  },
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          {
            key: "Referrer-Policy",
            value: "strict-origin-when-cross-origin",
          },
          { key: "X-Frame-Options", value: "DENY" },
        ],
      },
      {
        source: "/Nimeet_Shah_Resume.md",
        headers: [
          { key: "Content-Type", value: "text/markdown; charset=utf-8" },
          { key: "X-Content-Type-Options", value: "nosniff" },
        ],
      },
      {
        source: "/Nimeet_Shah_Resume.pdf",
        headers: [{ key: "X-Content-Type-Options", value: "nosniff" }],
      },
    ];
  },
  async redirects() {
    return [
      {
        source: "/resume.pdf",
        destination: "/Nimeet_Shah_Resume.pdf",
        permanent: false,
      },
    ];
  },
  async rewrites() {
    return [
      {
        source: "/index.md",
        destination: "/resume.md",
      },
      {
        source: "/notes/:slug.md",
        destination: "/api/notes/:slug",
      },
    ];
  },
};

export default nextConfig;
