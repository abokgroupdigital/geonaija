import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  async redirects() {
    return [
      { source: "/quiz", destination: "/games/quiz", permanent: true },
      { source: "/puzzle", destination: "/games/puzzle", permanent: true },
      { source: "/game", destination: "/games/find-state", permanent: true },
    ];
  },
};

export default nextConfig;