import { MapPin, BookOpen, ShieldCheck, Scale } from "lucide-react";
import { Resources, SearchBox } from "@/components/Chrome";
import StateCards from "@/components/StateCards";
import { getAttorneys, site, origin } from "@/lib/data";
import { JsonLd } from "@/lib/seo";
export const dynamic = "force-dynamic";
export const metadata = {
  title: "Find a Truck Accident Attorney",
  alternates: { canonical: "/" },
};
export default async function Home() {
  const rows = await getAttorneys();
  return (
    <>
      <JsonLd
        data={[
          {
            "@context": "https://schema.org",
            "@type": "Organization",
            name: site,
            url: origin,
          },
          {
            "@context": "https://schema.org",
            "@type": "WebSite",
            name: site,
            url: origin,
          },
        ]}
      />
      <section className="hero">
        <picture>
          <source
            media="(max-width:640px)"
            srcSet="/images/highway-truck-mobile.webp"
          />
          <source
            media="(max-width:1200px)"
            srcSet="/images/highway-truck-1200.webp"
          />
          <img
            src="/images/highway-truck.webp"
            alt=""
            fetchPriority="high"
            width="1920"
            height="640"
          />
        </picture>
        <div className="wrap hero-inner">
          <div className="kicker gold">
            <span />
            ATTORNEY DIRECTORY
          </div>
          <h1>
            Find a truck accident
            <br />
            <em>lawyer near you.</em>
          </h1>
          <p>
            Research attorneys, compare their experience, and find legal
            representation after a truck crash.
          </p>
          <SearchBox />
          <div className="popular">
            Browse by state <a href="/texas/">Texas</a>
            <a href="/california/">California</a>
            <a href="/florida/">Florida</a>
            <a href="/states/">All 50 states</a>
          </div>
        </div>
      </section>
      <div className="trust">
        <div className="wrap trustrow">
          <span>
            <Scale />
            Independent directory
          </span>
          <span>
            <ShieldCheck />
            Source-linked profiles
          </span>
          <span>
            <BookOpen />
            Public methodology
          </span>
        </div>
      </div>
      <div className="wrap homesections">
        <section>
          <div className="sectionhead">
            <div>
              <div className="kicker">
                <span />
                STATE DIRECTORY
              </div>
              <h2>Browse attorneys by state</h2>
            </div>
            <a className="textlink" href="/states/">
              View all 50 states
            </a>
          </div>
          <StateCards rows={rows} />
        </section>
        <section>
          <div className="kicker">
            <span />
            RESOURCE LIBRARY
          </div>
          <h2>Understanding your truck accident case</h2>
          <Resources />
        </section>
      </div>
    </>
  );
}
