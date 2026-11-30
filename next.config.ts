import type { NextConfig } from "next";

// Attachments: 10 MB per file (validated in the domain), up to 25 MB per upload request.
const MAX_REQUEST_BODY = "25mb";

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  experimental: {
    serverActions: { bodySizeLimit: MAX_REQUEST_BODY },
    // proxy.ts buffers request bodies; keep the same limit or uploads get truncated
    proxyClientMaxBodySize: MAX_REQUEST_BODY,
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
