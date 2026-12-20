import { Container } from "./Section";
import { Markdown } from "./Markdown";

/** One legal page: title, "last updated" date and the Markdown text. */
export function LegalPage({ eyebrow, title, updated, source }: { eyebrow: string; title: string; updated: string; source: string }) {
  return (
    <Container className="flex flex-col gap-10 pb-24 sm:pb-36">
      <header className="flex flex-col gap-4">
        <p className="eyebrow">{eyebrow}</p>
        <h1 className="h-section max-w-4xl">{title}</h1>
        {updated ? <p className="text-base text-muted">Last updated {updated}</p> : null}
      </header>
      <div className="max-w-3xl">
        <Markdown source={source} />
      </div>
    </Container>
  );
}
