import type { NextConfig } from "next";

const backendUrl = process.env.NEXT_PUBLIC_BACKEND_URL?.replace(/\/+$/, "");

const nextConfig: NextConfig = {
  output: "standalone",
  // No `X-Powered-By: Next.js` header (AKK-439 item 3).
  poweredByHeader: false,
  // `/` is the public marketing landing page (app/(marketing)/page.tsx). It
  // redirects to /dashboard itself when NEXT_PUBLIC_MARKETING_LANDING=false.
  // It is the only home page: the old CMS page at /home permanently (308)
  // redirects to it; Next.js keeps the query string (AKK-369).
  async redirects() {
    return [{ source: "/home", destination: "/", permanent: true }];
  },
  async headers() {
    return [
      {
        source: "/sw.js",
        headers: [
          { key: "Cache-Control", value: "no-cache, no-store, must-revalidate" },
        ],
      },
    ];
  },
  images: {
    remotePatterns: [
      {
        protocol: "https",
        hostname: "picsum.photos",
      },
    ],
  },
};

if (backendUrl) {
  nextConfig.rewrites = async () => [
    {
      source: "/api/auth/:path*",
      destination: `${backendUrl}/api/auth/:path*`,
    },
    {
      source: "/api/v1/onboarding",
      destination: `${backendUrl}/api/v1/onboarding`,
    },
    {
      source: "/api/v1/students/:path*",
      destination: `${backendUrl}/api/v1/students/:path*`,
    },
    {
      source: "/api/v1/consultants/:path*",
      destination: `${backendUrl}/api/v1/consultants/:path*`,
    },
    {
      source: "/api/v1/consultants",
      destination: `${backendUrl}/api/v1/consultants`,
    },
    {
      source: "/api/v1/assignments/:path*",
      destination: `${backendUrl}/api/v1/assignments/:path*`,
    },
    {
      source: "/api/v1/assignments",
      destination: `${backendUrl}/api/v1/assignments`,
    },
    {
      source: "/api/v1/courses/:path*",
      destination: `${backendUrl}/api/v1/courses/:path*`,
    },
    {
      source: "/api/v1/courses",
      destination: `${backendUrl}/api/v1/courses`,
    },
    {
      source: "/api/v1/me",
      destination: `${backendUrl}/api/v1/me`,
    },
    {
      source: "/api/v1/me/:path*",
      destination: `${backendUrl}/api/v1/me/:path*`,
    },
    {
      source: "/api/v1/me/assignments",
      destination: `${backendUrl}/api/v1/me/assignments`,
    },
    {
      source: "/api/v1/me/assignments/:path*",
      destination: `${backendUrl}/api/v1/me/assignments/:path*`,
    },
    {
      source: "/api/v1/me/consultant",
      destination: `${backendUrl}/api/v1/me/consultant`,
    },
    {
      source: "/api/v1/me/appointments",
      destination: `${backendUrl}/api/v1/me/appointments`,
    },
    {
      source: "/api/v1/me/courses",
      destination: `${backendUrl}/api/v1/me/courses`,
    },
    {
      source: "/api/v1/document-types",
      destination: `${backendUrl}/api/v1/document-types`,
    },
    {
      source: "/api/v1/required-documents",
      destination: `${backendUrl}/api/v1/required-documents`,
    },
    {
      source: "/api/v1/required-documents/:path*",
      destination: `${backendUrl}/api/v1/required-documents/:path*`,
    },
    {
      source: "/api/v1/me/required-documents",
      destination: `${backendUrl}/api/v1/me/required-documents`,
    },
    {
      source: "/api/v1/me/documents",
      destination: `${backendUrl}/api/v1/me/documents`,
    },
    {
      source: "/api/v1/me/documents/:path*",
      destination: `${backendUrl}/api/v1/me/documents/:path*`,
    },
    {
      source: "/api/v1/documents",
      destination: `${backendUrl}/api/v1/documents`,
    },
    {
      source: "/api/v1/documents/:path*",
      destination: `${backendUrl}/api/v1/documents/:path*`,
    },
    {
      source: "/api/v1/payments/revenue",
      destination: `${backendUrl}/api/v1/payments/revenue`,
    },
    {
      source: "/api/v1/invoices",
      destination: `${backendUrl}/api/v1/invoices`,
    },
    {
      source: "/api/v1/invoices/:path*",
      destination: `${backendUrl}/api/v1/invoices/:path*`,
    },
    {
      source: "/api/v1/payments/:path*",
      destination: `${backendUrl}/api/v1/payments/:path*`,
    },
    {
      source: "/api/v1/payments",
      destination: `${backendUrl}/api/v1/payments`,
    },
    {
      source: "/api/v1/me/payments",
      destination: `${backendUrl}/api/v1/me/payments`,
    },
    {
      source: "/api/v1/applications/:path*",
      destination: `${backendUrl}/api/v1/applications/:path*`,
    },
    {
      source: "/api/v1/applications",
      destination: `${backendUrl}/api/v1/applications`,
    },
    {
      source: "/api/v1/appointments/:path*",
      destination: `${backendUrl}/api/v1/appointments/:path*`,
    },
    {
      source: "/api/v1/appointments",
      destination: `${backendUrl}/api/v1/appointments`,
    },
    {
      source: "/api/v1/languages",
      destination: `${backendUrl}/api/v1/languages`,
    },
    {
      source: "/api/v1/conversations/:path*",
      destination: `${backendUrl}/api/v1/conversations/:path*`,
    },
    {
      source: "/api/v1/conversations",
      destination: `${backendUrl}/api/v1/conversations`,
    },
    // Site content management + public content/media (AKK-322).
    {
      source: "/api/v1/site-content/:path*",
      destination: `${backendUrl}/api/v1/site-content/:path*`,
    },
    // Admin endpoints: retention settings/status, storage status (AKK-813, AKK-820).
    {
      source: "/api/v1/admin/:path*",
      destination: `${backendUrl}/api/v1/admin/:path*`,
    },
    {
      source: "/api/v1/public/:path*",
      destination: `${backendUrl}/api/v1/public/:path*`,
    },
  ];
}

export default nextConfig;
