import "./style.css";
import { Header, Footer } from "@/components/Chrome";
import { origin, site } from "@/lib/data";
import type { Metadata } from "next";
export const metadata: Metadata = {
  metadataBase: new URL(origin),
  title: { default: site, template: "%s | " + site },
  description:
    "Research truck accident attorneys by location, compare source-linked profiles, and explore practical guides and crash data.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>
        <a href="#main" className="skip">
          Skip to content
        </a>
        <Header />
        <main id="main">{children}</main>
        <Footer />
      </body>
    </html>
  );
}
