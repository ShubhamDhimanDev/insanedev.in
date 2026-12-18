import type { Metadata, Viewport } from "next";
import { Bricolage_Grotesque, Instrument_Serif } from "next/font/google";
import { ClickTracker } from "@/components/ClickTracker";
import { ThemeScript } from "@/components/ThemeScript";
import { IS_LIVE } from "@/lib/seo";
import "./globals.css";

const bricolage = Bricolage_Grotesque({
  variable: "--font-bricolage",
  subsets: ["latin"],
  axes: ["opsz"],
  display: "swap",
});

// Accent serif for one emphasised word per heading (docs/19). Regular + italic only.
const serif = Instrument_Serif({
  variable: "--font-serif",
  subsets: ["latin"],
  weight: "400",
  style: ["normal", "italic"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://insanedev.in"),
  title: "Shubham Dhiman | Freelance SaaS & Full-Stack Developer",
  description:
    "Slow product, stuck MVP, bookings lost to phone calls? Freelance full-stack developer Shubham Dhiman solves business problems with SaaS, web apps and AI. Free estimate.",
  applicationName: "insanedev",
  authors: [{ name: "Shubham Dhiman", url: "https://insanedev.in" }],
  alternates: { canonical: "/" },
  openGraph: {
    type: "website",
    url: "/",
    siteName: "insanedev",
    title: "Shubham Dhiman | Freelance SaaS & Full-Stack Developer",
    description:
      "Multi-tenant SaaS platforms, business websites and AI integrations, built by one developer from first call to launch.",
    locale: "en",
  },
  twitter: { card: "summary_large_image" },
  // Not indexable until SITE_LIVE=true at build time (lib/seo.ts).
  robots: IS_LIVE ? { index: true, follow: true } : { index: false, follow: false },
};

// Follows the device setting. A manual toggle changes the page colours but not
// the browser UI colour (see docs/15-build-plan.md).
export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#111214" },
    { media: "(prefers-color-scheme: light)", color: "#f4f2e9" },
  ],
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // suppressHydrationWarning: ThemeScript sets data-theme/data-mode/style
    // on <html> before React hydrates.
    <html lang="en" className={`${bricolage.variable} ${serif.variable} h-full`} suppressHydrationWarning>
      <head>
        <ThemeScript />
      </head>
      <body className="flex min-h-full flex-col">
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        {children}
        <ClickTracker />
      </body>
    </html>
  );
}
