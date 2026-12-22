import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Native or dynamic-require packages that must be loaded from node_modules, not bundled.
  serverExternalPackages: ["imapflow", "mailparser", "nodemailer", "sharp", "maxmind", "mmdb-lib"],
  async redirects() {
    return [
      // www serves the same site, and portfolio was the first version's own address.
      // Keep one address for search engines.
      ...["www.insanedev.in", "portfolio.insanedev.in"].map((host) => ({
        source: "/:path*",
        has: [{ type: "host" as const, value: host }],
        destination: "https://insanedev.in/:path*",
        permanent: true,
      })),
      // The first version of the site had its home page at these addresses, and Google still lists
      // /index1. A permanent redirect moves that listing to the real home page.
      ...["/index1", "/index1.html", "/index.html"].map((source) => ({ source, destination: "/", permanent: true })),
      // Case study pages of the first version. The ones still told on the home page go to their card
      // (ids in CASE_STUDIES, lib/site.ts), the rest to the section.
      ...Object.entries({
        "ceulocker-legacy-database-migration": "case-ceu-locker",
        "backpackerlist-candidate-search-api": "case-backpackerlist",
        "multi-site-cicd-docker-pipeline": "case-cicd",
        "sessionora-multi-tenant-scheduling": "case-sessionora",
      }).map(([slug, id]) => ({ source: `/case-studies/${slug}`, destination: `/#${id}`, permanent: true })),
      { source: "/case-studies/:slug*", destination: "/#case-studies", permanent: true },
    ];
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "X-Frame-Options", value: "DENY" },
          { key: "Content-Security-Policy", value: "frame-ancestors 'none'" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
          // Only takes effect over HTTPS. No includeSubDomains, so other subdomains are unaffected.
          { key: "Strict-Transport-Security", value: "max-age=31536000" },
        ],
      },
    ];
  },
  experimental: {
    agentFeedback: true,
    // /admin goes through proxy.ts, which buffers request bodies (10 MB by default, then silently
    // cuts them off). Image uploads are capped at 8 MB, so leave headroom for the form overhead.
    proxyClientMaxBodySize: "12mb",
  },
  cacheComponents: true,
  partialPrefetching: true,
  turbopack: {
    rules: {
      "*.css": {
        loaders: ["@tailwindcss/turbopack"],
        as: "*.css",
      },
    },
  },
};

export default nextConfig;
