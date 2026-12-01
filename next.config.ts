import type { NextConfig } from "next";

// Attachments: 10 MB per file (validated in the domain), up to 25 MB per upload request.
const MAX_REQUEST_BODY = "25mb";

const nextConfig: NextConfig = {
  // Self-contained server in .next/standalone for the Docker image (no node_modules install at runtime)
  output: "standalone",
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    serverActions: { bodySizeLimit: MAX_REQUEST_BODY },
    // proxy.ts buffers request bodies; keep the same limit or uploads get truncated
    proxyClientMaxBodySize: MAX_REQUEST_BODY,
  },
  async headers() {
    return [
      {
        source: "/(.*)",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(self), microphone=(), geolocation=()" },
        ],
      },
      {
        // Always fetch the latest service worker, and let it run only same-origin scripts
        source: "/sw.js",
        headers: [
          { key: "Content-Type", value: "application/javascript; charset=utf-8" },
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
          { key: "Content-Security-Policy", value: "default-src 'self'; script-src 'self'" },
        ],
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
