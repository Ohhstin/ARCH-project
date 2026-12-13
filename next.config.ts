import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: false,
  async rewrites() {
    return [
      { source: "/:studio(end|muttom)", destination: "/portfolio" },
      { source: "/:studio(end|muttom)/:page(about|people|contact|careers|news|sustainability|service|portfolio)", destination: "/:page" },
      { source: "/:studio(end|muttom)/projects/:slug", destination: "/projects/:slug" },
    ];
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      {
        protocol: "https",
        hostname: "*.public.blob.vercel-storage.com",
      },
    ],
    // Allow locally uploaded images served from /uploads/
    localPatterns: [
      {
        pathname: "/uploads/**",
        search: "",
      },
    ],
  },
};

export default nextConfig;
