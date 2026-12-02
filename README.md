# Top Truck Crash Lawyers

A Next.js and TypeScript attorney directory backed by Supabase Postgres and Supabase Auth, deployed on Vercel. Public profiles are sourced records. Numerical scores require current eligibility evidence and editorial review.

## Development

Use Node 22.13 or newer. Run `npm ci` and `npm run dev`. Without database configuration, public pages read the dated, real-data snapshot in `data/`. Profile-request storage and editor login require a connected database. An error from a configured database is surfaced to the caller.

## Backend and deployment

1. Link a dedicated Supabase project and apply `supabase db push`. The migrations set row-level security, database search, review tables, ranking snapshots, and a monthly stale-source queue.
2. Copy `.env.example` to `.env.local` for local development. Set the project URL, publishable key and server-only secret. To initialize a new database, set a TLS Postgres connection string as `DATABASE_URL` and run `npm run seed`. The seed is transactional and preserves existing edits. New seed data goes through the review workflow before changing an existing public profile.
3. Allow an editor by inserting their lowercased email into `directory_private.editors` through Supabase SQL. Set `EDITOR_EMAIL` to the same address. Set the Supabase Auth site URL and allowed callback URL to the production origin and its `/admin/auth/` path. Configure a transactional SMTP sender for sign-in emails to editors beyond Supabase's default delivery restrictions.
4. Import this repository as a Next.js project in Vercel. Configure production server environment variables and deploy. Vercel supplies the production alias used for canonicals. Set `SITE_URL` when switching to a verified custom domain and update the Supabase Auth redirects.
5. Run `npm run build` for production type and bundle checks. Visit `/admin/` to review candidate sources and submissions, manage publication, edit editorial copy, review eligibility, adjust weights and publish evidence-backed scores.

## Research

Install Python dependencies with `python -m pip install -r scripts/requirements.txt`. Run `python scripts/research_attorneys.py --output ../research-run` to collect research-only candidates and detect changes. Add `--export-reviewed data/attorneys.json` to reproduce the approved records. Review the resulting diff. The scraper checks robots rules and separates discovery, issuer listings and firm-biography evidence. It does not certify bar eligibility or automatically publish new candidates. The initial private research queue can be imported from `data/research-candidates.json` alongside the public seed. This local file is intentionally excluded from the public repository.

The five-market launch covers Texas, Florida, California, Georgia and Illinois. Search supports names, firms, city/state and listed office ZIP codes. Listings are alphabetical. Published score snapshots expire after three months. Each profile links to public evidence. The admin membership, source-review records and submissions are protected by RLS.

## Editorial and assets

Use `/admin/google-reviews/` to find an attorney, preview the correct Maps listing, and save it as an office or individual listing. Editors can refresh or disconnect a saved listing. Firm-published Maps embeds work without a key. For attributed written reviews, enable Places API (New) on a billing-enabled Google Cloud project, restrict a server key to that API, set `GOOGLE_PLACES_API_KEY` in Vercel Production, and deploy. Google supplies reviews when requested. Supabase stores the listing connection and refresh time.

Legal reference articles identify sources and outstanding legal review. The research section includes the original five-state selection, definitions, limitations and CSV. Published laws awaiting legal review, thin geographic pages, search and filters are excluded from indexation. Sitemaps are generated from published records.

The truck photograph is an original generated illustration. State silhouettes are derived from the Census-based us-atlas dataset. Font files and their licenses are bundled in `public/fonts/`.
