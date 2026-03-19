import type { NextConfig } from "next";

function resolveBackendOrigin() {
  const configuredOrigin = process.env.INTERNAL_API_ORIGIN?.trim();
  if (configuredOrigin) {
    return configuredOrigin.replace(/\/$/, "");
  }

  const hostport = process.env.INTERNAL_API_HOSTPORT?.trim();
  if (hostport) {
    return `http://${hostport}`;
  }

  return "http://127.0.0.1:4000";
}

const nextConfig: NextConfig = {
  reactStrictMode: true,
  async rewrites() {
    const backendOrigin = resolveBackendOrigin();

    return [
      {
        source: "/api/:path*",
        destination: `${backendOrigin}/:path*`,
      },
      {
        source: "/api-docs",
        destination: `${backendOrigin}/docs`,
      },
    ];
  },
};

export default nextConfig;
