import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  /* config options here */
  allowedDevOrigins: ["192.168.1.49"],
  async redirects() {
    return [
      {
        source: "/blogs",
        destination: "https://blogs.punjabskillup.in/",
        permanent: true,
      },
      {
        source: "/blogs/:path*",
        destination: "https://blogs.punjabskillup.in/:path*",
        permanent: true,
      },
      {
        source: "/blog",
        destination: "https://blogs.punjabskillup.in/",
        permanent: true,
      },
      {
        source: "/blog/:path*",
        destination: "https://blogs.punjabskillup.in/:path*",
        permanent: true,
      },
    ];
  },
  cacheComponents: false,
  partialPrefetching: false,
  serverExternalPackages: ["sharp"],
  experimental: {
    serverActions: {
      bodySizeLimit: "9mb",
    },
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "*.supabase.co",
        pathname: "/storage/v1/object/sign/**",
      },
    ],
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
