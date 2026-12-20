import type { Metadata } from "next";
import { LegalPage } from "@/components/LegalPage";
import { getSettings } from "@/lib/content";
import { DEFAULT_TERMS } from "@/lib/legal-defaults";

export const metadata: Metadata = {
  title: "Terms of Use",
  description: "The simple rules for using this site.",
  alternates: { canonical: "/terms" },
};

export default async function Page() {
  const { legal } = await getSettings();
  return <LegalPage eyebrow="Legal" title="Terms of Use" updated={legal.termsUpdated} source={legal.terms || DEFAULT_TERMS} />;
}
