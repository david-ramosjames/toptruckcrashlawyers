import {
  Menu,
  Search,
  Scale,
  BookOpen,
  ChartNoAxesColumnIncreasing,
  MapPin,
} from "lucide-react";
import Brand from "./Brand";
export function Header() {
  return (
    <header>
      <div className="mast wrap">
        <Brand />
        <nav aria-label="Main navigation">
          <a href="/rankings/">Attorney directory</a>
          <a href="/guides/">Legal guides</a>
          <a href="/statistics/">Crash research</a>
          <a href="/methodology/">Methodology</a>
        </nav>
        <a className="header-cta" href="/search/">
          <Search size={16} /> Find an attorney
        </a>
        <details className="mobilemenu">
          <summary aria-label="Navigation menu">
            <Menu />
          </summary>
          <div>
            {[
              ["/rankings/", "Attorney directory"],
              ["/guides/", "Legal guides"],
              ["/statistics/", "Crash research"],
              ["/methodology/", "Methodology"],
            ].map(([h, t]) => (
              <a key={h} href={h}>
                {t}
              </a>
            ))}
          </div>
        </details>
      </div>
    </header>
  );
}
export function Footer() {
  return (
    <footer>
      <div className="wrap footergrid">
        <div>
          <Brand />
          <p>
            An independent directory of truck accident attorneys and
            public-source research.
          </p>
        </div>
        <div>
          <b>Explore</b>
          <a href="/states/">Browse by state</a>
          <a href="/rankings/">Attorney directory</a>
          <a href="/guides/">Legal guides</a>
          <a href="/faq/">Common questions</a>
        </div>
        <div>
          <b>About the directory</b>
          <a href="/methodology/">Ranking methodology</a>
          <a href="/editorial-policy/">Editorial policy</a>
          <a href="/privacy/">Privacy &amp; terms</a>
          <a href="/submit-attorney/">Suggest an attorney</a>
          <a href="/claim-profile/">Claim a profile</a>
        </div>
      </div>
      <div className="wrap fine">
        Top Truck Crash Lawyers · General information. Contact a licensed
        attorney for advice about your case.
      </div>
    </footer>
  );
}
export function SearchBox({
  q = "",
  auto = false,
}: {
  q?: string;
  auto?: boolean;
}) {
  return (
    <form className="searchbox" action="/search/" role="search">
      <MapPin size={21} />
      <input
        name="q"
        aria-label="State, city, ZIP code or attorney name"
        placeholder="Enter a state, city or ZIP code"
        defaultValue={q}
        autoFocus={auto}
        maxLength={120}
      />
      <button type="submit">
        <Search size={17} /> Find attorneys
      </button>
    </form>
  );
}
export function Resources() {
  return (
    <div className="resourcegrid">
      {(
        [
          [
            BookOpen,
            "Legal guides",
            "Prepare for your first conversation with an attorney.",
            "/guides/",
          ],
          [
            ChartNoAxesColumnIncreasing,
            "Crash research",
            "Explore the numbers behind large-truck crashes.",
            "/statistics/",
          ],
          [
            Scale,
            "Our methodology",
            "See how listings are researched and reviewed.",
            "/methodology/",
          ],
        ] as const
      ).map(([Icon, t, d, h]) => (
        <a className="resource" href={h} key={h}>
          <Icon size={25} />
          <h3>{t}</h3>
          <p>{d}</p>
        </a>
      ))}
    </div>
  );
}
