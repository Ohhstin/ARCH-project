import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  devIndicators: false,
  async redirects() {
    return [
      { source: "/muttom/:path*", destination: "/muttam/:path*", permanent: true },
      { source: "/service", destination: "/people", permanent: true },
      { source: "/:studio(end|muttam)/service", destination: "/:studio/people", permanent: true },
      // Projects open inside the home page archive; they have no page of their own.
      { source: "/projects/:slug", destination: "/end?project=:slug", permanent: false },
      { source: "/:studio(end|muttam)/projects/:slug", destination: "/:studio?project=:slug", permanent: false },
    ];
  },
  async rewrites() {
    return [
      { source: "/:studio(end|muttam)", destination: "/portfolio" },
      { source: "/:studio(end|muttam)/:page(about|people|contact|careers|news|sustainability|portfolio|furniture)", destination: "/:page" },
    ];
  },
  images: {
    remotePatterns: [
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
