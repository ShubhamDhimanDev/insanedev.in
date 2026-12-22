import Link from "next/link";
import { saveLegalAction } from "../../actions";
import { PageHead } from "../../_components/bits";
import { AdminForm, SubmitButton, TextArea } from "../../_components/ui";
import { DEFAULT_PRIVACY, DEFAULT_TERMS } from "@/lib/legal-defaults";
import { requireAdmin } from "@/lib/server/auth";
import { readSettings } from "@/lib/server/settings";

// Admin pages read the session on every request; they are not meant to be prerendered.
export const instant = false;

function Page({ which, title, text, stored, updated }: { which: "privacy" | "terms"; title: string; text: string; stored: boolean; updated: string }) {
  return (
    <div className="adm-card" id={which}>
      <h2>{title}</h2>
      <p className="adm-hint mb-3">
        Public page: <a className="link" href={`/${which}`} target="_blank" rel="noopener">/{which}</a> · last updated {updated} · {stored ? "your own text" : "the suggested text"}
      </p>
      <AdminForm action={saveLegalAction} key={`${which}-${stored}`}>
        <input type="hidden" name="page" value={which} />
        <TextArea
          name={which}
          label={`${title} (Markdown)`}
          defaultValue={text}
          rows={22}
          hint="Headings with ## and ###, **bold**, [links](https://...), and lists with “- ”. Saving a change sets the last-updated date to today."
        />
        <div>
          <SubmitButton>Save</SubmitButton>
        </div>
      </AdminForm>
      {stored ? (
        <AdminForm action={saveLegalAction} className="mt-4" key={`${which}-reset`}>
          <input type="hidden" name="page" value={which} />
          <input type="hidden" name={which} value="" />
          <SubmitButton className="btn btn-sm" pending="Resetting…">
            Go back to the suggested text
          </SubmitButton>
        </AdminForm>
      ) : null}
    </div>
  );
}

export default async function LegalPagesPage({ searchParams }: PageProps<"/admin/legal">) {
  await requireAdmin();
  const terms = (await searchParams).page === "terms";
  const { legal } = await readSettings();
  return (
    <>
      <PageHead title="Legal pages">
        The Privacy Policy and Terms of Use shown at /privacy and /terms and linked from the footer. They start with suggested text written for how this site actually works (enquiries, comments, anonymous statistics). Edit them if that changes, and have a lawyer read them if the business grows. Claude can edit them too.
      </PageHead>
      <nav className="adm-tabs" aria-label="Choose a page">
        <Link href="/admin/legal" aria-current={terms ? undefined : "page"}>
          Privacy Policy
        </Link>
        <Link href="/admin/legal?page=terms" aria-current={terms ? "page" : undefined}>
          Terms of Use
        </Link>
      </nav>
      {terms ? (
        <Page which="terms" title="Terms of Use" text={legal.terms || DEFAULT_TERMS} stored={!!legal.terms} updated={legal.termsUpdated} />
      ) : (
        <Page which="privacy" title="Privacy Policy" text={legal.privacy || DEFAULT_PRIVACY} stored={!!legal.privacy} updated={legal.privacyUpdated} />
      )}
    </>
  );
}
