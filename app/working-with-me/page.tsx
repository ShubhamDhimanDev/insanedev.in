import type { Metadata } from "next";
import { pageMetadata } from "@/components/ServicePage";
import { WorkingWithMe } from "@/components/WorkingWithMe";
import { WORKING } from "@/lib/services";

export const generateMetadata = (): Promise<Metadata> => pageMetadata(WORKING.path, WORKING.seo);

export default function Page() {
  return <WorkingWithMe />;
}
