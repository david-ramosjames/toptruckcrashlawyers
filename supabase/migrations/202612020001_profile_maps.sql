create table if not exists public.attorney_maps (
  attorney_slug text primary key references public.attorneys(slug) on delete cascade,
  place_id text check (place_id ~ '^[A-Za-z0-9_-]{10,255}$'),
  embed_url text check (length(embed_url) <= 10000 and embed_url ~ '^https://www\.google\.com/maps/embed\?pb='),
  listing_kind text not null default 'office' check (listing_kind in ('office','attorney')),
  checked_at timestamptz not null default now(),
  check (place_id is not null or embed_url is not null)
);
alter table public.attorney_maps enable row level security;
grant select on public.attorney_maps to anon,authenticated;
grant insert,update,delete on public.attorney_maps to authenticated;
create policy published_maps on public.attorney_maps for select using (
  exists(select 1 from public.attorneys a where a.slug=attorney_slug and a.published)
);
create policy editor_maps on public.attorney_maps for all to authenticated
  using ((select public.is_directory_editor())) with check ((select public.is_directory_editor()));
