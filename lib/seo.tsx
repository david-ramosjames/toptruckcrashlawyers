import { origin } from "./data";
export const absolute = (path: string) => new URL(path, origin).href;
export function JsonLd({ data }: { data: unknown }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(data).replace(/</g, "\\u003c"),
      }}
    />
  );
}
export function Breadcrumbs({ items }: { items: [string, string][] }) {
  const all: [string, string][] = [["Home", "/"], ...items];
  return (
    <>
      <nav className="crumbs" aria-label="Breadcrumb">
        {all.map(([label, path], i) => (
          <span key={path}>
            {i > 0 && <i>/</i>}
            {i === all.length - 1 ? label : <a href={path}>{label}</a>}
          </span>
        ))}
      </nav>
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: all.map(([name, path], i) => ({
            "@type": "ListItem",
            position: i + 1,
            name,
            item: absolute(path),
          })),
        }}
      />
    </>
  );
}
