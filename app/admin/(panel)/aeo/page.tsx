import { saveAeoAction } from "../../actions";
import { PageHead } from "../../_components/bits";
import { AdminForm, Check, SubmitButton, TextArea } from "../../_components/ui";
import { requireAdmin } from "@/lib/server/auth";
import { listPublishedPosts } from "@/lib/server/posts";
import { readSettings } from "@/lib/server/settings";
import { buildLlmsTxt } from "@/lib/llms";
import { formatQa } from "@/lib/admin-format";
import { AI_CRAWLERS } from "@/lib/settings-types";

// Admin pages read the session on every request; they are not meant to be prerendered.
export const instant = false;

export default async function AeoPage() {
  await requireAdmin();
  const [settings, posts] = await Promise.all([readSettings(), listPublishedPosts()]);
  const { aeo } = settings;
  return (
    <>
      <PageHead title="AEO: answers from AI assistants">
        Answer engine optimisation: make it easy for ChatGPT, Claude, Perplexity and Google’s AI answers to describe you correctly and cite you.
      </PageHead>

      <div className="adm-cols">
      <div className="adm-col">
      <div className="adm-card">
        <AdminForm action={saveAeoAction}>
          <TextArea name="summary" label="Who are you, in one or two sentences" rows={3} defaultValue={aeo.summary} hint="The first thing in llms.txt. Write it the way you want an AI to repeat it." />
          <TextArea name="facts" label="Key facts" rows={6} defaultValue={aeo.facts.join("\n")} hint="One short factual line each: where you work from, languages, how pricing works, response time, what you do not do." />
          <TextArea
            name="faqs"
            label="Extra questions and answers"
            rows={12}
            defaultValue={formatQa(aeo.faqs)}
            hint={
              <>
                Format: <code>Q: question</code>, then <code>A: answer</code>, blank line between pairs. These appear in the FAQ section of the home page, in FAQ structured data and in llms.txt. The questions already on the page are included automatically.
              </>
            }
          />
          <TextArea name="llmsExtra" label="Extra text for llms.txt (Markdown)" rows={5} defaultValue={aeo.llmsExtra} />
          <Check name="includePostsInLlms" label="List published blog posts in llms.txt" defaultChecked={aeo.includePostsInLlms} hint="llms-full.txt always carries the full text of every published post." />

          <fieldset className="adm-field">
            <legend className="adm-label">AI crawlers: tick the ones to BLOCK</legend>
            <p className="adm-hint">Unticked means allowed (the default). Blocking search bots stops AI tools from citing you.</p>
            <div className="mt-2 flex flex-col gap-1">
              {AI_CRAWLERS.map((c) => (
                <Check
                  key={c.id}
                  name="blocked"
                  value={c.id}
                  defaultChecked={aeo.blockedCrawlers.includes(c.id)}
                  label={
                    <>
                      <b>{c.id}</b> <span className="text-muted">({c.owner})</span>
                    </>
                  }
                  hint={c.note}
                />
              ))}
            </div>
          </fieldset>
          <div>
            <SubmitButton>Save AEO settings</SubmitButton>
          </div>
        </AdminForm>
      </div>

      </div>
      <div className="adm-col">
      <div className="adm-card">
        <h2>Preview: /llms.txt</h2>
        <pre className="adm-code" style={{ whiteSpace: "pre-wrap" }}>{buildLlmsTxt(settings, posts)}</pre>
        <p className="mt-3 text-sm text-muted">
          Live files: <a className="link" href="/llms.txt" target="_blank">llms.txt</a> · <a className="link" href="/llms-full.txt" target="_blank">llms-full.txt</a>
        </p>
      </div>

      </div>
      </div>
    </>
  );
}
