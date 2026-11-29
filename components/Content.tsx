import { BookOpen, FileBarChart, ExternalLink } from "lucide-react";
import type { Article, FAQ, Source } from "@/lib/types";
import { JsonLd, absolute } from "@/lib/seo";
export function Sources({ items }: { items: Source[] }) {
  return (
    <div className="sources">
      <strong>Sources</strong>
      <ul>
        {items.map((s) => (
          <li key={s.url}>
            <a href={s.url} rel="external">
              {s.label}
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
export function Library({ items, base }: { items: Article[]; base: string }) {
  return (
    <div className="bookgrid">
      {items.map((a) => (
        <a className="book" key={a.slug} href={base + a.slug + "/"}>
          {base === "/statistics/" ? <FileBarChart /> : <BookOpen />}
          <h3>{a.title}</h3>
          <p>{a.description}</p>
        </a>
      ))}
    </div>
  );
}
export function Questions({ items }: { items: FAQ[] }) {
  return (
    <div className="prose">
      {items.map((f) => (
        <details key={f.slug} className="faq">
          <summary>{f.question}</summary>
          <p>{f.answer}</p>
          <Sources items={f.sources} />
        </details>
      ))}
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "FAQPage",
          mainEntity: items.map((f) => ({
            "@type": "Question",
            name: f.question,
            acceptedAnswer: { "@type": "Answer", text: f.answer },
          })),
        }}
      />
    </div>
  );
}
export function ReadArticle({ a, path }: { a: Article; path: string }) {
  return (
    <div className="split">
      <article className="prose">
        {a.rows && (
          <>
            <h2>{a.year} state comparison</h2>
            <div className="tablewrap">
              <table>
                <thead>
                  <tr>
                    {a.columns?.map((x) => (
                      <th key={x}>{x}</th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {a.rows.map((r) => (
                    <tr key={r.label}>
                      <td>{r.label}</td>
                      <td>{r.value}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <p>
              <a href={a.csv} download>
                Download the data (CSV)
              </a>
            </p>
          </>
        )}
        {a.sections.map((s) => (
          <section key={s.heading}>
            <h2>{s.heading}</h2>
            <p>{s.body}</p>
          </section>
        ))}
        <Sources items={a.sources} />
        <p className="muted">
          Sources checked{" "}
          {(a as Article & { sourceCheckedAt?: string }).sourceCheckedAt}.{" "}
          {a.rows ? "" : "General information. Legal review pending."}
        </p>
      </article>
      <aside className="side">
        <h3>Explore the directory</h3>
        <a href={a.state ? "/" + a.slug + "/" : "/states/"}>
          Find attorneys {a.state ? "in " + a.state : "by state"}
        </a>
        <a href="/faq/">Frequently asked questions</a>
        <a href="/editorial-policy/">Editorial standards</a>
      </aside>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": a.rows ? "Dataset" : "Article",
          name: a.title,
          headline: a.title,
          description: a.description,
          url: absolute(path),
          citation: a.sources.map((s) => s.url),
          ...(a.csv
            ? {
                distribution: {
                  "@type": "DataDownload",
                  encodingFormat: "text/csv",
                  contentUrl: absolute(a.csv),
                },
              }
            : {}),
        }}
      />
    </div>
  );
}
