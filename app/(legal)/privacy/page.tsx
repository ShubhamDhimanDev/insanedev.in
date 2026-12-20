import type { Metadata } from "next";
import { LegalPage } from "@/components/LegalPage";
import { getSettings } from "@/lib/content";
import { DEFAULT_PRIVACY } from "@/lib/legal-defaults";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "What this site collects about you, why, and what you can ask me to do with it.",
  alternates: { canonical: "/privacy" },
};

export default async function Page() {
  const { legal } = await getSettings();
  return <LegalPage eyebrow="Legal" title="Privacy Policy" updated={legal.privacyUpdated} source={legal.privacy || DEFAULT_PRIVACY} />;
}
