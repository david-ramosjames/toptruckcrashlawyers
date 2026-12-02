import Candidate from "@/components/Candidate";
import AdminTools from "@/components/AdminTools";
import { authorizedDb } from "@/lib/editor";
import { connected } from "@/lib/data";
import { signIn, signOut, setPublication, moderate, rank } from "./actions";
export const dynamic = "force-dynamic";
export const metadata = {
  title: "Editorial workspace",
  robots: { index: false, follow: false },
};
function Review({ table, id }: { table: string; id: string }) {
  return (
    <form action={moderate} className="actions">
      <input type="hidden" name="table" value={table} />
      <input type="hidden" name="id" value={id} />
      <button className="secondary" name="status" value="reviewed">
        Mark reviewed
      </button>
      <button className="secondary" name="status" value="dismissed">
        Dismiss
      </button>
    </form>
  );
}
function Visibility({
  kind,
  slug,
  published,
}: {
  kind: string;
  slug: string;
  published: boolean;
}) {
  return (
    <form action={setPublication}>
      <input type="hidden" name="kind" value={kind} />
      <input type="hidden" name="slug" value={slug} />
      <button
        className="secondary"
        name="show"
        value={published ? "no" : "yes"}
      >
        {published ? "Unpublish" : "Publish"}
      </button>
    </form>
  );
}
export default async function Admin({
  searchParams,
}: {
  searchParams: Promise<{ notice?: string }>;
}) {
  const { notice } = await searchParams;
  const db = connected ? await authorizedDb() : null;
  const messages: Record<string, string> = {
    "weight-invalid": "Weights must total 100.",
    "bar-invalid": "A matching state bar evidence record is required.",
    "candidate-saved": "Reviewed profile published.",
    "candidate-invalid":
      "Check for an existing profile and confirm the required evidence.",
    sent: "Check the authorized editor’s inbox for a sign-in link. Open it in this browser.",
    failed: "Sign-in could not be completed. Request a fresh link.",
    "ranking-invalid":
      "Score was withheld. Check the bar eligibility, evidence, explanation and weights.",
    "ranking-saved": "Reviewed score published.",
  };
  if (!db)
    return (
      <div className="wrap interior">
        <h1>Editorial workspace</h1>
        {notice && <p className="notice">{messages[notice]}</p>}
        {connected ? (
          <form className="formgrid" action={signIn}>
            <label>
              Editor email
              <input name="email" type="email" required />
            </label>
            <button className="btn">Email me a sign-in link</button>
          </form>
        ) : (
          <p>Connect Supabase to enable editorial sign-in.</p>
        )}
      </div>
    );
  const [att, ed, review, inbox, criteria, scores] = await Promise.all([
    db.from("attorneys").select("slug,profile,published").order("slug"),
    db
      .from("editorial_content")
      .select("kind,slug,document,published")
      .order("kind"),
    db
      .from("research_candidates")
      .select("key,record,status")
      .eq("status", "pending")
      .order("key"),
    db
      .from("profile_requests")
      .select("id,subject,email,kind,message,source")
      .eq("status", "pending")
      .order("created_at", { ascending: false }),
    db.from("ranking_criteria").select("key,weight"),
    db
      .from("ranking_snapshots")
      .select("attorney_slug,state_code,score,reviewed_at")
      .order("reviewed_at", { ascending: false })
      .limit(20),
  ]);
  if ([att, ed, review, inbox, criteria, scores].some((r) => r.error))
    throw Error("Editorial data unavailable");
  return (
    <div className="wrap interior">
      <h1>Editorial workspace</h1>
      <form action={signOut}>
        <button className="secondary">Sign out</button>
      </form>
      <p><a className="btn" href="/admin/google-reviews/">Manage Google reviews</a></p>
      {notice && <p className="notice">{messages[notice]}</p>}
      <h2>Coverage and indexation</h2>
      <p>
        {att.data?.filter((a) => a.published).length} published profiles ·{" "}
        {review.data?.length} pending candidates ·{" "}
        {ed.data?.filter((a) => a.published).length} published resources.{" "}
        <a className="inline" href="/sitemap.xml">
          View live sitemap
        </a>
      </p>
      <h2>Profile requests</h2>
      {!inbox.data?.length && <p>No pending claims or submissions.</p>}
      {inbox.data?.map((r) => (
        <details className="faq" key={r.id}>
          <summary>
            {r.subject} · {r.kind}
          </summary>
          <p>
            {r.email} · {r.message}
          </p>
          <a className="inline" href={r.source}>
            Supporting source
          </a>
          <Review table="profile_requests" id={r.id} />
        </details>
      ))}
      <h2>Research queue</h2>
      {review.data?.map((r) => (
        <details className="faq" key={r.key}>
          <summary>
            {r.record.name} · {r.record.stateCode}
          </summary>
          <p>
            {r.record.firm} · {r.record.city} · {r.record.checkedAt}
          </p>
          <a className="inline" href={r.record.sourceUrl}>
            {r.record.sourceLabel}
          </a>
            {r.record.editorialReview && (
              <aside className="notice">
                <strong>Last reviewed {r.record.editorialReview.checkedAt}</strong>
                <p>{r.record.editorialReview.reason}</p>
                <div className="actions">
                  {r.record.editorialReview.barUrl && (
                    <a className="inline" href={r.record.editorialReview.barUrl}>Licensing source</a>
                  )}
                  {r.record.editorialReview.practiceUrl && (
                    <a className="inline" href={r.record.editorialReview.practiceUrl}>Practice source</a>
                  )}
                </div>
              </aside>
            )}
          <Review table="research_candidates" id={r.key} />
          <Candidate id={r.key} data={r.record} />
        </details>
      ))}
      <h2>Published records</h2>
      <details className="faq">
        <summary>Profiles and sources</summary>
        {att.data?.map((a) => (
          <div className="result" key={a.slug}>
            <div>
              <b>{a.profile.name}</b>
              <p>
                <a className="inline" href={a.profile.sourceUrl}>
                  Source record
                </a>{" "}
                · {a.profile.checkedAt}
                {a.published && <> · <a className="inline" href={"/admin/google-reviews/?attorney=" + encodeURIComponent(a.slug)}>Manage reviews and portrait</a></>}
              </p>
            </div>
            <Visibility kind="attorney" slug={a.slug} published={a.published} />
          </div>
        ))}
      </details>
      <details className="faq">
        <summary>Manage editorial and research pages</summary>
        {ed.data?.map((a) => (
          <div className="result" key={a.kind + a.slug}>
            <span>{a.document.title || a.document.question}</span>
            <Visibility kind={a.kind} slug={a.slug} published={a.published} />
          </div>
        ))}
      </details>
      <h2>Ranking review</h2>
      <p>
        Current weights:{" "}
        {criteria.data?.map((c) => c.key + " " + c.weight + "%").join(", ")}.
      </p>
      <details className="faq">
        <summary>Record an evidence-backed score</summary>
        <form className="formgrid" action={rank}>
          <label>
            Attorney slug
            <input name="slug" required />
          </label>
          <label>
            State abbreviation
            <input name="state" required maxLength={2} />
          </label>
          <label>
            Reviewed active bar record URL
            <input type="url" name="bar" required />
          </label>
          <label>
            Evidence by criterion (JSON)
            <textarea
              name="evidence"
              required
              rows={5}
              placeholder={
                '{"trucking_litigation":{"fraction":0.8,"source":"https://…"}}'
              }
            />
          </label>
          <label>
            Published explanation
            <textarea name="explanation" required minLength={40} />
          </label>
          <button className="btn">Publish reviewed score</button>
        </form>
      </details>
      <AdminTools weights={criteria.data || []} documents={ed.data || []} />
      <h3>Recent ranking history</h3>
      {scores.data?.length ? (
        scores.data.map((s) => (
          <p key={s.attorney_slug + s.reviewed_at}>
            {s.attorney_slug} · {s.state_code} · {s.score} · {s.reviewed_at}
          </p>
        ))
      ) : (
        <p>No scores have been published.</p>
      )}
    </div>
  );
}
