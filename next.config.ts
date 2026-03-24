import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  output: "standalone",
  // basePath: "/pulse-reader", // PROD: uncomment for deploy
  basePath: "",
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "**",
      },
    ],
  },
  experimental: {
    serverActions: {
      allowedOrigins: ["localhost:3000", "localhost:3001", "app.taketakeia.com.br"],
    },
  },
};

export default nextConfig;
