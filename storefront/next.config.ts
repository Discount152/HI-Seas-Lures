import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  transpilePackages: ["@atlasfront/core"],
  async redirects() {
    return [
      { source: "/help", destination: "/support", permanent: true },
      { source: "/builder", destination: "/lure-finder", permanent: true },
      { source: "/Builder", destination: "/lure-finder", permanent: true },
      { source: "/builder/results", destination: "/lure-finder/results", permanent: true },
      { source: "/Builder/results", destination: "/lure-finder/results", permanent: true },
      { source: "/products", destination: "/shop", permanent: true },
      { source: "/colors", destination: "/shop", permanent: false },
      { source: "/bo/site-images", destination: "/bo/content/copy", permanent: true },
      { source: "/bo/stories", destination: "/bo/content/stories", permanent: true },
      { source: "/bo/bank", destination: "/bo/finance/bank", permanent: true },
      { source: "/bo/deductions", destination: "/bo/finance/deductions-tax", permanent: true },
      { source: "/bo/tax", destination: "/bo/finance/deductions-tax", permanent: true },
      { source: "/bo/payroll", destination: "/bo/finance/payroll", permanent: true },
      { source: "/bo/purchases", destination: "/bo/finance/purchases", permanent: true },
      { source: "/bo/purchases/:id", destination: "/bo/finance/purchases/:id", permanent: true },
      { source: "/bo/finance", destination: "/bo/finance/overview", permanent: true },
      { source: "/bo/content", destination: "/bo/content/copy", permanent: true },
    ];
  },
  images: {
    unoptimized: true,
    localPatterns: [
      { pathname: "/p/api/site-images/**" },
      { pathname: "/p/bo/api/products/**" },
    ],
    remotePatterns: [
      { protocol: "http", hostname: "localhost", port: "8000" },
      { protocol: "http", hostname: "localhost", port: "8787" },
      { protocol: "http", hostname: "127.0.0.1", port: "8000" },
      { protocol: "http", hostname: "127.0.0.1", port: "8787" },
      { protocol: "https", hostname: "*.workers.dev" },
      { protocol: "https", hostname: "*.hi-seaslures.com" },
      { protocol: "https", hostname: "*.r2.cloudflarestorage.com" },
    ],
  },
};

export default nextConfig;
