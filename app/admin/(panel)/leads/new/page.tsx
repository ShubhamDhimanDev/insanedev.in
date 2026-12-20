import { createLeadAction } from "../../../actions";
import { PageHead } from "../../../_components/bits";
import { AdminForm, Check, SelectField, SubmitButton, TextArea, TextField } from "../../../_components/ui";
import { requireAdmin } from "@/lib/server/auth";
import { LEAD_STATUSES } from "@/lib/server/leads";
import { CONTACT } from "@/lib/site";

// Admin pages read the session on every request; they are not meant to be prerendered.
export const instant = false;

export default async function NewLead() {
  await requireAdmin();
  return (
    <>
      <PageHead title="Add a lead">For someone who reached you another way: a call, LinkedIn, a referral.</PageHead>
      <div className="adm-card">
        <AdminForm action={createLeadAction}>
          <div className="adm-two">
            <TextField name="name" label="Name" required />
            <TextField name="email" label="Email" type="email" required />
          </div>
          <TextArea name="goal" label="What they need" rows={5} required />
          <fieldset className="adm-field">
            <legend className="adm-label">Type of project</legend>
            <div className="flex flex-wrap gap-x-6 gap-y-1">
              {CONTACT.projectTypes.map((t) => (
                <Check key={t} name="types" value={t} label={t} />
              ))}
            </div>
          </fieldset>
          <div className="adm-two">
            <TextField name="budget" label="Budget" />
            <TextField name="when" label="When to start" />
            <TextField name="source" label="Where they came from" placeholder="LinkedIn, referral…" />
            <TextField name="link" label="Link (site or brief)" />
          </div>
          <SelectField name="status" label="Status" defaultValue="new" options={LEAD_STATUSES.map((s) => ({ value: s, label: s }))} />
          <div>
            <SubmitButton>Add lead</SubmitButton>
          </div>
        </AdminForm>
      </div>
    </>
  );
}
