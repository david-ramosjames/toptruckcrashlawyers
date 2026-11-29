import {
  updateWeights,
  editArticle,
  reviewEligibility,
} from "@/app/admin/editor-actions";
export default function AdminTools({
  weights,
  documents,
}: {
  weights: { key: string; weight: number }[];
  documents: {
    kind: string;
    slug: string;
    document: Record<string, unknown>;
  }[];
}) {
  return (
    <>
      <details className="faq">
        <summary>Edit ranking weights</summary>
        <form className="formgrid" action={updateWeights}>
          {weights.map((w) => (
            <label key={w.key}>
              {w.key.replaceAll("_", " ")}
              <input
                name={w.key}
                type="number"
                min="0"
                max="100"
                required
                defaultValue={w.weight}
              />
            </label>
          ))}
          <button className="btn">Save weights</button>
        </form>
      </details>
      <details className="faq">
        <summary>Verify a bar record for ranking eligibility</summary>
        <form className="formgrid" action={reviewEligibility}>
          <label>
            Attorney slug
            <input name="slug" required />
          </label>
          <label>
            State abbreviation
            <input name="state" required maxLength={2} />
          </label>
          <label>
            Existing state bar source URL
            <input name="source" type="url" required />
          </label>
          <label>
            Eligibility confirmed today
            <select name="eligible">
              <option value="no">Withhold eligibility</option>
              <option value="yes">Eligible to practice</option>
            </select>
          </label>
          <button className="btn">Record bar review</button>
        </form>
      </details>
      <details className="faq">
        <summary>Edit guide, FAQ or research text</summary>
        {documents.map((d) => (
          <details key={d.kind + d.slug} className="faq">
            <summary>{String(d.document.title || d.document.question)}</summary>
            <form className="formgrid adminform" action={editArticle}>
              <input type="hidden" name="kind" value={d.kind} />
              <input type="hidden" name="slug" value={d.slug} />
              <label>
                {d.kind === "faqs" ? "Answer" : "Summary"}
                <textarea
                  name="description"
                  rows={3}
                  required
                  defaultValue={String(
                    d.document.description || d.document.answer,
                  )}
                />
              </label>
              {Array.isArray(d.document.sections) &&
                d.document.sections.map((s, i) => (
                  <label key={i}>
                    {s.heading}
                    <textarea
                      name={"section" + i}
                      rows={4}
                      required
                      defaultValue={s.body}
                    />
                  </label>
                ))}
              <button className="btn">Save editorial changes</button>
            </form>
          </details>
        ))}
      </details>
    </>
  );
}
