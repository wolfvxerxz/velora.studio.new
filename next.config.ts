import type { NextConfig } from "next";

const isExport = process.env.EXPORT === 'true'

const nextConfig: NextConfig = {
  ...(isExport ? { output: 'export' } : {}),
  // Keep WebLLM out of the server bundle — it's browser-only
  serverExternalPackages: ["@mlc-ai/web-llm"],
  eslint: {
    ignoreDuringBuilds: true,
  },
  images: {
    unoptimized: true,
  },
  compress: true,
  poweredByHeader: false,
  // Live previews of client sites are static exports in public/live; serve each folder's index.html
  ...(isExport ? {} : {
    // Start a project moved to the cal.com booking page
    async redirects() {
      return [
        { source: "/start", destination: "https://cal.com/vuk-m/15min", permanent: false },
        // one address for the whole site: www and the duplicate project's vercel.app go to velora.studio
        ...["www.velora.studio", "velorastudionew.vercel.app"].map((host) => ({
          source: "/:path*", has: [{ type: "host" as const, value: host }], destination: "https://velora.studio/:path*", permanent: true,
        })),
        // pages that were removed, so Google stops reporting them as 404
        // old pages retired in Dec 2026: the homepage is the whole site now
        ...["/blog", "/work", "/services", "/industries", "/compare", "/pricing", "/glossary", "/15-min"].flatMap((p) => [
          { source: p, destination: "/", permanent: true },
          { source: `${p}/:slug*`, destination: "/", permanent: true },
        ]),
      ]
    },
    // client-site previews are copies of other sites; keep them out of the index
    async headers() {
      return [{ source: "/live/:path*", headers: [{ key: "X-Robots-Tag", value: "noindex" }] }]
    },
    async rewrites() {
      return {
        // the homepage is a single static page (public/home.html, built from ~/velora-steel/build.py)
        // Velora Icons, the icon tester (public/icons, synced from ~/zero-icons/sync-velora.sh)
        beforeFiles: [{ source: "/", destination: "/home.html" }, { source: "/icons", destination: "/icons/index.html" }],
        afterFiles: [
          { source: "/live/:site", destination: "/live/:site/index.html" },
          { source: "/live/:site/:page", destination: "/live/:site/:page/index.html" },
        ],
        fallback: [],
      }
    },
  }),
  reactStrictMode: true,
  compiler: {
    removeConsole: process.env.NODE_ENV === 'production',
  },
};

export default nextConfig;
