alter table public.attorney_maps drop constraint if exists attorney_maps_embed_url_check;
alter table public.attorney_maps add constraint attorney_maps_embed_url_check check (
  length(embed_url) <= 10000 and (
    embed_url ~ '^https://www\.google\.com/maps/embed\?pb=!'
    or (embed_url ~ '^https://maps\.google\.com/maps\?' and embed_url ~ '[?&]output=embed(&|$)' and embed_url ~ '[?&]q=[^&]+')
  )
);
