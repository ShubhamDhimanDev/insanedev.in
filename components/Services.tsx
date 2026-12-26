import Link from "next/link";
import { SERVICE_PAGES, SERVICES_HOME, WORKING, serviceUrl } from "@/lib/services";
import { Icon } from "./Icon";
import { Section } from "./Section";

/** Home page: one card per service page, then the way to /working-with-me. */
export function Services() {
  return (
    <Section id="services" eyebrow={SERVICES_HOME.eyebrow} heading={SERVICES_HOME.heading} lead={SERVICES_HOME.lead}>
      <ul className="grid gap-5 lg:grid-cols-3">
        {SERVICE_PAGES.map((s) => (
          <li key={s.slug} className="tile tile-hover glow relative flex flex-col gap-4 !p-6 sm:!p-8">
            <Icon name={s.icon} className="size-9 text-accent-text" />
            <h3 className="h-card !text-[clamp(24px,2.4vw,30px)]">
              <Link href={serviceUrl(s)} className="stretched-link no-underline" data-track="service_click" data-track-label={s.slug}>
                {s.name}
              </Link>
            </h3>
            <p className="text-base text-text-2 sm:text-lg">{s.card}</p>
          </li>
        ))}
      </ul>
      <div className="flex flex-col gap-6 border-t-2 border-ink pt-8 md:flex-row md:items-center md:justify-between">
        <div className="flex flex-col gap-1">
          <p className="text-xl font-semibold sm:text-2xl">{SERVICES_HOME.working.title}</p>
          <p className="text-base text-text-2 sm:text-lg">{SERVICES_HOME.working.body}</p>
        </div>
        <Link href={WORKING.path} className="btn btn-outline shrink-0" data-track="service_click" data-track-label="working-with-me">
          {SERVICES_HOME.working.cta}
        </Link>
      </div>
    </Section>
  );
}
