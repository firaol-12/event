import type { NextConfig } from "next";

// Server-side address of the NestJS API. The browser never calls it directly:
// it uses /api/*, which this app proxies, so the session cookie stays first-party.
const API_URL = process.env.API_URL ?? "http://localhost:4000";
// Public domain of the S3/R2 bucket that holds uploaded posters (backend STORAGE_DRIVER=s3)
const MEDIA_URL = process.env.MEDIA_URL ? new URL(process.env.MEDIA_URL) : null;

const nextConfig: NextConfig = {
  cacheComponents: true,
  partialPrefetching: true,
  images: {
    qualities: [70, 85],
    remotePatterns: [
      { protocol: "https", hostname: "images.unsplash.com", pathname: "/**" },
      // Google profile photos (Google sign-in)
      { protocol: "https", hostname: "lh3.googleusercontent.com", pathname: "/**" },
      ...(MEDIA_URL ? [{ protocol: MEDIA_URL.protocol.slice(0, -1) as "https" | "http", hostname: MEDIA_URL.hostname, pathname: "/**" }] : []),
    ],
  },
  async rewrites() {
    return [{ source: "/api/:path*", destination: `${API_URL}/:path*` }];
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