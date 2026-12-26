import type { Metadata } from "next";
import { ServicePage, pageMetadata } from "@/components/ServicePage";
import { SERVICES_BY_SLUG, serviceUrl } from "@/lib/services";

const s = SERVICES_BY_SLUG.booking;

export const generateMetadata = (): Promise<Metadata> => pageMetadata(serviceUrl(s), s.seo);

export default function Page() {
  return <ServicePage s={s} />;
}
