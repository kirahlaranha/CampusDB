import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: false,
  async redirects() {
    return [
      {
        source: "/organizations/org-0075-slug",
        destination: "/organizations/project-dronaid",
        permanent: true,
      },
    ];
  },
};

export default nextConfig;
