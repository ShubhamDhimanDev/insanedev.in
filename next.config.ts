import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  // Native or dynamic-require packages that must be loaded from node_modules, not bundled.
  serverExternalPackages: ["imapflow", "mailparser", "nodemailer", "sharp", "maxmind", "mmdb-lib"],
  async redirects() {
    return [
      // www serves the same site; keep one address for search engines.
      {
        source: "/:path*",
        has: [{ type: "host", value: "www.insanedev.in" }],
        destination: "https://insanedev.in/:path*",
        permanent: true,
      },
      // The first version of the site had its home page at these addresses, and Google still lists
      // /index1 and /index2. A permanent redirect moves that listing to the real home page.
      ...["/index1", "/index1.html", "/index2", "/index2.html", "/index.html"].map((source) => ({ source, destination: "/", permanent: true })),
      // There is no page listing the services: the home page does that.
      { source: "/services", destination: "/#services", permanent: false },
      // Case study pages of the first version, which lived both at the top level and under
      // /case-studies. The ones still told on the home page go to their card (ids in CASE_STUDIES,
      // lib/site.ts), the rest to the section.
      ...Object.entries({
        "ceulocker-legacy-database-migration": "case-ceu-locker",
        "backpackerlist-candidate-search-api": "case-backpackerlist",
        "multi-site-cicd-docker-pipeline": "case-cicd",
        "sessionora-multi-tenant-scheduling": "case-sessionora",
        "ai-chatbot-rag-pipeline": "case-studies",
        "restaurant-live-kitchen-display": "case-studies",
      }).flatMap(([slug, id]) =>
        [`/${slug}`, `/case-studies/${slug}`].map((source) => ({ source, destination: `/#${id}`, permanent: true })),
      ),
      { source: "/case-studies/:slug*", destination: "/#case-studies", permanent: true },
      // Blog posts of the first version that Google still lists. Remove a line here before
      // publishing a new post at that address. The Laravel one is matched by how it starts,
      // because only the start of its address is known.
      {
        source: "/blog/how-to-use-claude-code-for-coding-plan-mode-agents-and-more",
        destination: "/blog/how-to-start-agentic-coding-ai-agents",
        permanent: true,
      },
      { source: "/blog/:slug(why-every-laravel-develop.*)", destination: "/blog", permanent: true },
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
