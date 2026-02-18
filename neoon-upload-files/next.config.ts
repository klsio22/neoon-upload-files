import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // Permite uploads grandes (até 20GB total)
  experimental: {
    serverActions: {
      bodySizeLimit: "20gb",
    },
  },
};

export default nextConfig;
