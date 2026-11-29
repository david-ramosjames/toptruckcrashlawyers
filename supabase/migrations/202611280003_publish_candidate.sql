begin;
create function public.publish_researched_candidate(p_key text,p_profile jsonb) returns text language plpgsql security definer set search_path='' as $$
declare c public.research_candidates; s text:=p_profile->>'slug'; f text:=p_profile->>'firmSlug'; st text:=p_profile->>'stateCode'; new_profile jsonb;
begin
 if not public.is_directory_editor() then raise exception 'Editor access required';end if;
 select * into strict c from public.research_candidates where key=p_key for update;
 if c.status<>'pending' or s !~ '^[a-z0-9]+(-[a-z0-9]+)*$' or f !~ '^[a-z0-9]+(-[a-z0-9]+)*$' or coalesce(p_profile->>'practiceUrl','') !~ '^https://' or length(trim(coalesce(p_profile->>'summary','')))<60 or coalesce(c.record->>'sourceUrl','') !~ '^https?://' then raise exception 'Review the source, summary, and identifiers';end if;
 if exists(select 1 from public.attorneys where slug=s or (lower(profile->>'name')=lower(p_profile->>'name') and state_code=st)) then raise exception 'An existing profile matches this candidate';end if;
 new_profile=p_profile||jsonb_build_object('state',(select name from public.states where code=st),'sourceUrl',c.record->>'sourceUrl','sourceLabel',c.record->>'sourceLabel','checkedAt',current_date,'verificationStatus','source-listed','certifications','[]'::jsonb,'barAdmissions','[]'::jsonb);
 insert into public.law_firms(slug,name) values(f,new_profile->>'firm') on conflict do nothing;
 insert into public.attorneys(slug,firm_slug,state_code,profile,published) values(s,f,st,new_profile,true);
 insert into public.attorney_evidence(attorney_slug,kind,source_url,checked_on,details) values(s,'practice',new_profile->>'practiceUrl',current_date,jsonb_build_object('summary',new_profile->>'summary'));
 update public.research_candidates set status='reviewed',reviewed_at=now() where key=p_key;
 return s;
end $$;
revoke all on function public.publish_researched_candidate(text,jsonb) from public,anon;
grant execute on function public.publish_researched_candidate(text,jsonb) to authenticated;
commit;
