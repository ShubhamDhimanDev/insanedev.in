import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import { Sora } from "next/font/google";
import { ClickTracker } from "@/components/ClickTracker";
import { CookieBanner } from "@/components/CookieBanner";
import { ThemeScript } from "@/components/ThemeScript";
import { getSettings } from "@/lib/content";
import { isIndexable } from "@/lib/seo";
import "./globals.css";

// One family for everything, the same as pryontechnologies.com (Sora, 400 to 800).
const sora = Sora({
  variable: "--font-sora",
  subsets: ["latin"],
  display: "swap",
});

export async function generateMetadata(): Promise<Metadata> {
  // Edited in the admin panel (SEO page); refreshed the moment it is saved.
  const { seo } = await getSettings();
  const shareImage = seo.ogImage ? [{ url: seo.ogImage }] : undefined;
  return {
    metadataBase: new URL("https://insanedev.in"),
    title: { default: seo.homeTitle, template: seo.titleTemplate },
    description: seo.homeDescription,
    applicationName: seo.siteName,
    authors: [{ name: "Shubham Dhiman", url: "https://insanedev.in" }],
    alternates: { canonical: "/" },
    openGraph: {
      type: "website",
      url: "/",
      siteName: seo.siteName,
      title: seo.homeTitle,
      description: seo.homeDescription,
      locale: "en",
      images: shareImage,
    },
    twitter: {
      card: "summary_large_image",
      site: seo.twitterHandle ? `@${seo.twitterHandle.replace(/^@/, "")}` : undefined,
      images: shareImage,
    },
    verification: {
      google: seo.googleVerification || undefined,
      other: seo.bingVerification ? { "msvalidate.01": seo.bingVerification } : undefined,
    },
    // Not indexable until SITE_LIVE=true at build time, or "Indexing: on" in the admin SEO page.
    robots: isIndexable(seo.indexing) ? { index: true, follow: true } : { index: false, follow: false },
  };
}

// Dark is the default theme. A manual toggle changes the page colours but not
// the browser UI colour (see docs/15-build-plan.md).
export const viewport: Viewport = {
  themeColor: "#111214",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // suppressHydrationWarning: ThemeScript sets data-theme/data-mode/style
    // on <html> before React hydrates.
    <html lang="en" className={`${sora.variable} h-full`} suppressHydrationWarning>
      <head>
        <ThemeScript />
      </head>
      <body className="flex min-h-full flex-col">
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        {children}
        {/* usePathname() needs a boundary on routes whose params are unknown at build time. */}
        <Suspense fallback={null}>
          <ClickTracker />
          <CookieBanner />
        </Suspense>
      </body>
    </html>
  );
}
