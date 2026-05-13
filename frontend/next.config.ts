import type { NextConfig } from "next";

const backendRewrite =
  process.env.INTERNAL_API_REWRITE_TARGET || "http://localhost:5000";

const nextConfig: NextConfig = {
  output: "standalone",
  async rewrites() {
    return [
      {
        source: '/api/:path*',
        destination: `${backendRewrite}/api/:path*`,
      },
      {
        source: '/uploads/:path*',
        destination: `${backendRewrite}/uploads/:path*`,
      },
    ];
  },
};

export default nextConfig;
