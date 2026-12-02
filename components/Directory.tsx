"use client";
import { useEffect, useState } from "react";
import type { Attorney } from "@/lib/types";
import { MapPin } from "lucide-react";
export default function Directory({
  rows,
  compact = false,
}: {
  rows: Attorney[];
  compact?: boolean;
}) {
  const [selected, set] = useState<string[]>([]);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    try {
      const ids = JSON.parse(sessionStorage.getItem("compare") || "[]");
      if (Array.isArray(ids))
        set(ids.filter((x) => typeof x === "string").slice(0, 3));
    } catch {}
    setReady(true);
  }, []);
  function save(ids: string[]) {
    set(ids);
    try {
      sessionStorage.setItem("compare", JSON.stringify(ids));
    } catch {}
  }
  return (
    <>
      {!compact && (
        <div className="comparebar">
          <span>Compare up to 3 attorneys</span>
          <button
            className="btn"
            disabled={selected.length < 2}
            onClick={() =>
              location.assign(
                "/compare/?ids=" + encodeURIComponent(selected.join(",")),
              )
            }
          >
            Compare ({selected.length})
          </button>
          {selected.length > 0 && (
            <button className="secondary" onClick={() => save([])}>
              Clear
            </button>
          )}
        </div>
      )}
      <ul className="results">
        {rows.map((a) => (
          <li key={a.slug} className="result">
            {a.portraitSource && <img className="result-portrait" src={a.portraitUrl || "/images/attorneys/"+a.slug+".webp"} referrerPolicy="no-referrer" alt="" width="64" height="80" loading="lazy" />}
            <div className="result-info">
              <small>
                <MapPin
                  size={14}
                  style={{ display: "inline", verticalAlign: "-2px" }}
                />{" "}
                {a.city}, {a.stateCode}
              </small>
              <h3>
                <a href={"/attorneys/" + a.slug + "/"}>{a.name}</a>
              </h3>
              <p>{a.firm}</p>
              <a className="detail-link" href={"/attorneys/" + a.slug + "/"}>
                View profile
              </a>
            </div>
            {!compact && (
              <label>
                <input
                  type="checkbox"
                  checked={selected.includes(a.slug)}
                  disabled={
                    !ready ||
                    (!selected.includes(a.slug) && selected.length >= 3)
                  }
                  onChange={(e) =>
                    save(
                      e.target.checked
                        ? [...selected, a.slug]
                        : selected.filter((id) => id !== a.slug),
                    )
                  }
                />{" "}
                Compare<span className="sr"> {a.name}</span>
              </label>
            )}
          </li>
        ))}
      </ul>
    </>
  );
}
