import { saveSeoAction } from "../../actions";
import { Badge, PageHead } from "../../_components/bits";
import { AdminForm, CountedField, SelectField, SubmitButton, TextArea, TextField } from "../../_components/ui";
import { requireAdmin } from "@/lib/server/auth";
import { auditSeo } from "@/lib/server/seo";
import { readSettings } from "@/lib/server/settings";
import { isIndexable } from "@/lib/seo";
import { SITE } from "@/lib/site";

// Admin pages read the session on every request; they are not meant to be prerendered.
export const instant = false;

export default async function SeoPage() {
  await requireAdmin();
  const [{ seo }, audit] = await Promise.all([readSettings(), auditSeo()]);
  const live = isIndexable(seo.indexing);
  return (
    <>
      <PageHead title="SEO">Titles, descriptions, sharing image and indexing for the whole site. Posts have their own SEO fields in the post editor.</PageHead>

      <div className="adm-cols">
      <div className="adm-col">
      <div className="adm-card">
        <h2>Settings</h2>
        <AdminForm action={saveSeoAction}>
          <CountedField name="homeTitle" label="Home page title" defaultValue={seo.homeTitle} ideal={[30, 60]} max={120} />
          <CountedField name="homeDescription" label="Home page description" defaultValue={seo.homeDescription} ideal={[70, 160]} max={320} multiline />
          <div className="adm-two">
            <TextField name="siteName" label="Site name" defaultValue={seo.siteName} />
            <TextField name="titleTemplate" label="Title template for other pages" defaultValue={seo.titleTemplate} hint="%s is replaced by the page title, e.g. “My post | insanedev”." />
            <TextField name="ogImage" label="Default share image" defaultValue={seo.ogImage} placeholder="https://… or /og.png" hint="Empty = the generated image at /opengraph-image." />
            <TextField name="twitterHandle" label="X / Twitter handle" defaultValue={seo.twitterHandle} placeholder="@yourhandle" />
            <TextField name="googleVerification" label="Google Search Console code" defaultValue={seo.googleVerification} hint="Only the content value from the verification meta tag." />
            <TextField name="bingVerification" label="Bing Webmaster code" defaultValue={seo.bingVerification} />
          </div>
          <SelectField
            name="indexing"
            label="Indexing"
            defaultValue={seo.indexing}
            hint="“Automatic” follows the SITE_LIVE build setting. Choose On when you launch, Off to hide the site again."
            options={[
              { value: "auto", label: `Automatic (SITE_LIVE is ${process.env.SITE_LIVE === "true" ? "true" : "not true"})` },
              { value: "on", label: "On: allow search engines" },
              { value: "off", label: "Off: block search engines" },
            ]}
          />
          <TextArea name="extraDisallow" label="Extra paths to block in robots.txt" rows={3} defaultValue={seo.extraDisallow.join("\n")} hint="One per line, starting with /. /api/ and /admin are always blocked." />
          <div>
            <SubmitButton>Save SEO settings</SubmitButton>
          </div>
        </AdminForm>
      </div>
      </div>
      <div className="adm-col">
      <div className="adm-card">
        <h2>Search preview (home page)</h2>
        <div className="adm-serp">
          <p className="adm-serp-url">{SITE.url}</p>
          <p className="adm-serp-title">{seo.homeTitle}</p>
          <p className="adm-serp-desc">{seo.homeDescription}</p>
        </div>
        <p className="mt-3">
          Indexing: <Badge kind={live ? "published" : "failed"}>{live ? "search engines may index" : "blocked (noindex + robots.txt)"}</Badge>
        </p>
      </div>

      <div className="adm-card">
        <h2>Checks</h2>
        {audit.issues.length === 0 ? (
          <p className="text-ok">No problems found in {audit.checked.posts} published post(s) and the site settings.</p>
        ) : (
          <div>
            {audit.issues.map((i, n) => (
              <div key={n} className="adm-issue">
                <Badge kind={i.level}>{i.level}</Badge>
                <div>
                  <code>{i.where}</code>
                  <p>{i.message}</p>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      <p className="text-sm text-muted">
        Generated for you: <a className="link" href="/sitemap.xml" target="_blank">sitemap.xml</a> · <a className="link" href="/robots.txt" target="_blank">robots.txt</a> · <a className="link" href="/blog/rss.xml" target="_blank">RSS</a>
      </p>

      </div>
      </div>
    </>
  );
}
