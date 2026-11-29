import { Button } from "./ui/button";
import { connected } from "@/lib/data";
export default function Submission({
  kind,
  person,
  status,
}: {
  kind: string;
  person: string;
  status: string;
}) {
  if (!connected)
    return (
      <div className="notice">
        Online profile requests will open when the editorial database is
        connected. You can still use each profile’s source link to contact the
        listed organization.
      </div>
    );
  if (status === "received")
    return (
      <div role="status" className="notice">
        Your request is in the editorial review queue.
      </div>
    );
  return (
    <form action="/api/requests/" method="post" className="formgrid">
      {status && (
        <p role="alert" className="notice">
          Your request could not be saved. Check the fields and try again later.
        </p>
      )}
      <input type="hidden" name="kind" value={kind} />
      <label>
        Your work email
        <input required type="email" maxLength={254} name="email" />
      </label>
      <label>
        Attorney or profile name
        <input required name="subject" maxLength={180} defaultValue={person} />
      </label>
      <label>
        Supporting public website
        <input
          required
          type="url"
          name="source"
          maxLength={1500}
          placeholder="https://"
        />
      </label>
      <label>
        Details for the editor
        <textarea
          name="message"
          rows={4}
          required
          minLength={10}
          maxLength={1500}
        />
      </label>
      <label className="trap" aria-hidden="true">
        Leave blank
        <input name="company_url" tabIndex={-1} autoComplete="off" />
      </label>
      <p className="muted">
        Use public professional information. Keep private case details out of
        this form.
      </p>
      <Button>Send for review</Button>
    </form>
  );
}
