export default function Policies({ kind }: { kind: string }) {
  return (
    <div className="prose">
      {kind === "methodology" ? (
        <>
          <h2>How attorneys enter the directory</h2>
          <p>
            Research starts with public trucking-law organizations and
            professional biographies. Each published record points to the
            material used to identify the attorney. An office location describes
            where the source lists an office. Check the applicable state bar
            before hiring counsel.
          </p>
          <h2>When a ranking can appear</h2>
          <p>
            Directory listings appear alphabetically. A scored entry requires
            confirmed active bar eligibility, documented evidence for each
            criterion, a written explanation, and editorial approval. Missing
            evidence keeps a record unranked. Payment cannot improve a position.
          </p>
          <h2>What reviewers consider</h2>
          <p>
            Reviewers evaluate trucking litigation work, supported case
            outcomes, relevant certifications, years of experience, peer
            recognition, client feedback, and contributions to trucking-law
            education. Results depend on the circumstances of each case.
          </p>
          <a href="/rankings/">Browse current listings</a>
        </>
      ) : kind === "editorial-policy" ? (
        <>
          <h2>Evidence and review</h2>
          <p>
            Profiles link to professional records and identify their
            source-check date. Firm descriptions and association listings have
            different evidentiary value from official bar records. A source
            check alone does not establish current licensing status.
          </p>
          <h2>Ownership, affiliations and advertising</h2>
          <p>
            The project has disclosed relationships with Ramos James Law and
            Trucking Chicas. Listings use the same evidence criteria for
            affiliated firms. This release carries no paid placements and does
            not sell inquiries.
          </p>
          <h2>Corrections</h2>
          <p>
            Attorneys and readers can flag outdated contact details, mistaken
            affiliations or other errors. Include a public source so an editor
            can check the requested change.
          </p>
          <a href="/claim-profile/">Request a correction</a>
        </>
      ) : (
        <>
          <h2>Information collected</h2>
          <p>
            Searches look up public directory records. Your browser keeps
            comparison selections for the current session. Hosting providers may
            process request metadata such as IP addresses for security and
            operation.
          </p>
          <h2>Profile requests</h2>
          <p>
            When available, submission and claim forms store your contact email,
            the profile reference and your correction in the directory’s
            Supabase database for editorial review. Include only public
            professional information. Use the correction form to request removal
            of a submission.
          </p>
          <h2>Google Maps and reviews</h2>
          <p>Google supplies the embedded office maps and the reviews shown for connected listings. When a map loads, the browser connects to Google. Use of these features is subject to the <a href="https://maps.google.com/help/terms_maps/">Google Maps terms</a> and <a href="https://policies.google.com/privacy">Google Privacy Policy</a>.</p>
          <h2>Contacting a lawyer</h2>
          <p>
            External links take you directly to a professional organization or
            law firm. That website’s privacy terms apply there. Using this
            directory does not establish an attorney-client relationship.
            Confirm representation, fees and availability directly with the
            firm.
          </p>
        </>
      )}
    </div>
  );
}
