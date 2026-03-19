import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  reactStrictMode: true,
  async rewrites() {
    return [
      {
        source: "/api/:path*",
        destination: "http://127.0.0.1:4000/:path*",
      },
      {
        source: "/api-docs",
        destination: "http://127.0.0.1:4000/docs",
      },
    ];
  },
};

export default nextConfig;
