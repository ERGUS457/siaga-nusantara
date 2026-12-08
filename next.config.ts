import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "data.bmkg.go.id",
      },
      {
        protocol: "https",
        hostname: "static.bmkg.go.id",
      },
    ],
  },
};

export default nextConfig;
