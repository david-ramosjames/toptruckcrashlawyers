export default function NotFound() {
  return (
    <article className="wrap interior">
      <h1>Page not found</h1>
      <p>
        This page may have moved. Browse the directory to find a current
        profile.
      </p>
      <a className="btn" href="/states/">
        Browse by state
      </a>
    </article>
  );
}
