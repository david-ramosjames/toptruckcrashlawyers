create or replace function public.set_attorney_portrait(p_slug text,p_image text,p_source text)
returns void language plpgsql security invoker set search_path = '' as $$
begin
  if not public.is_directory_editor() then raise exception 'Editor sign-in required'; end if;
  if p_image !~ '^https://[^[:space:]]+$' or p_source !~ '^https://[^[:space:]]+$'
    or p_image is null or p_source is null or length(p_image)>4096 or length(p_source)>2048 then
    raise exception 'Expected HTTPS image and source URLs';
  end if;
  update public.attorneys set profile=profile||jsonb_build_object('portraitUrl',p_image,'portraitSource',p_source) where slug=p_slug and published;
  if not found then raise exception 'Published attorney unavailable'; end if;
end; $$;
revoke all on function public.set_attorney_portrait(text,text,text) from public,anon;
grant execute on function public.set_attorney_portrait(text,text,text) to authenticated;
