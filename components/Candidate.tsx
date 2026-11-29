import { publishCandidate } from "@/app/admin/publish";
import { slug } from "@/lib/states";
export default function Candidate({
  id,
  data,
}: {
  id: string;
  data: {
    name: string;
    firm: string;
    city: string;
    stateCode: string;
    possibleProfileSlugs?: string[];
  };
}) {
  return (
    <details className="faq">
      <summary>Prepare a sourced profile</summary>
      {!!data.possibleProfileSlugs?.length && (
        <p>
          Possible existing profiles: {data.possibleProfileSlugs.join(", ")}.
          Check for a match before publishing.
        </p>
      )}
      <form className="formgrid" action={publishCandidate}>
        <input type="hidden" name="key" value={id} />
        {[
          ["name", "Attorney name", data.name],
          ["slug", "Unique profile slug", slug(data.name)],
          ["firm", "Current firm", data.firm],
          ["city", "Office city", data.city],
          ["stateCode", "Office state abbreviation", data.stateCode],
        ].map(([k, label, value]) => (
          <label key={k}>
            {label}
            <input name={k} defaultValue={value} required maxLength={160} />
          </label>
        ))}
        <label>
          Current firm biography with evidence of trucking work
          <input type="url" name="practiceUrl" required />
        </label>
        <label>
          Source-supported summary
          <textarea name="summary" minLength={60} maxLength={1500} required />
        </label>
        <label>
          Office ZIP code (optional)
          <input name="zip" pattern="[0-9]{5}" />
        </label>
        <button className="btn">Publish reviewed directory profile</button>
      </form>
    </details>
  );
}
