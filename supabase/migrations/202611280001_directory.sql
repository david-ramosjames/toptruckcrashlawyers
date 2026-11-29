begin;
create schema if not exists directory_private;
revoke all on schema directory_private from public;
create table directory_private.editors(email text primary key check(email=lower(email)));
create function public.is_directory_editor() returns boolean language sql stable security definer set search_path='' as $$
select exists(select 1 from directory_private.editors e where e.email=lower(auth.jwt()->>'email') and auth.uid() is not null)
$$;
revoke all on function public.is_directory_editor() from public;
grant execute on function public.is_directory_editor() to authenticated;
create table public.states(code text primary key,name text unique not null);
create table public.law_firms(slug text primary key,name text not null);
create table public.attorneys(slug text primary key,firm_slug text not null references public.law_firms,state_code text not null references public.states,profile jsonb not null,published boolean not null default false,check(profile->>'slug'=slug and profile->>'stateCode'=state_code and profile->>'firmSlug'=firm_slug));
create index attorney_geo on public.attorneys(state_code,(profile->>'city'));
create function public.attorney_terms(p jsonb) returns text language sql immutable parallel safe set search_path='' as $$select coalesce(p->>'name','')||' '||coalesce(p->>'firm','')||' '||coalesce(p->>'city','')||' '||coalesce(p->>'state','')||' '||coalesce(p->>'stateCode','')||' '||coalesce(p->>'zip','')$$;
create index attorney_search_idx on public.attorneys using gin(to_tsvector('simple',public.attorney_terms(profile)));
create function public.search_attorneys(query_text text) returns table(profile jsonb) language sql stable security invoker set search_path='' as $$select a.profile from public.attorneys a where a.published and (to_tsvector('simple',public.attorney_terms(a.profile)) @@ plainto_tsquery('simple',left(query_text,120)) or position(lower(trim(left(query_text,120))) in lower(public.attorney_terms(a.profile)))>0) order by a.profile->>'name'$$;
create table public.attorney_evidence(id bigint generated always as identity primary key,attorney_slug text not null references public.attorneys,kind text not null,source_url text not null check(source_url like 'https://%' or source_url like 'http://%'),checked_on date not null,details jsonb not null,unique(attorney_slug,kind,source_url));
create table public.editorial_content(kind text not null check(kind in('guides','laws','faqs','research')),slug text not null,position integer default 0,document jsonb not null,published boolean not null default false,primary key(kind,slug),check(document->>'slug'=slug));
create table public.research_candidates(key text primary key,record jsonb not null,status text not null default 'pending' check(status in('pending','reviewed','dismissed')),reviewed_at timestamptz);
create table public.profile_requests(id uuid primary key default gen_random_uuid(),kind text not null check(kind in('claim-profile','submit-attorney')),email text not null,subject text not null,source text not null,message text not null,created_at timestamptz default now(),status text not null default 'pending' check(status in('pending','reviewed','dismissed')));
create table directory_private.throttle(bucket text primary key,hits int not null,started timestamptz not null);
create function public.submit_directory_request(p_bucket text,p_kind text,p_email text,p_subject text,p_source text,p_message text) returns void language plpgsql security definer set search_path='' as $$
declare n int;
begin
 if length(p_email)>254 or length(p_message) not between 10 and 1500 or length(p_subject) not between 1 and 180 or length(p_source)>1500 or p_source !~ '^https?://' then raise exception 'Invalid request';end if;
 delete from directory_private.throttle where started<now()-interval '1 day';
 insert into directory_private.throttle as t values(p_bucket,1,now()) on conflict(bucket) do update set hits=case when t.started<now()-interval '1 hour' then 1 else t.hits+1 end, started=case when t.started<now()-interval '1 hour' then now() else t.started end returning hits into n;
 if n>5 then raise exception 'Please try again later';end if;
 insert into public.profile_requests(kind,email,subject,source,message) values(p_kind,p_email,p_subject,p_source,p_message);
end $$;
revoke all on function public.submit_directory_request(text,text,text,text,text,text) from public,anon,authenticated;
grant execute on function public.submit_directory_request(text,text,text,text,text,text) to service_role;
create table public.ranking_criteria(key text primary key,weight int not null check(weight between 0 and 100));
insert into public.ranking_criteria values('trucking_litigation',30),('case_outcomes',20),('certifications',15),('relevant_experience',10),('peer_recognition',10),('client_feedback',10),('education',5);
create table public.ranking_snapshots(id bigint generated always as identity primary key,attorney_slug text not null references public.attorneys,state_code text not null references public.states,score numeric not null check(score between 0 and 100),explanation text not null,evidence jsonb not null,bar_evidence text not null,weights jsonb not null,reviewed_at timestamptz not null default now(),reviewer uuid not null);
create view public.current_rankings with(security_invoker=true) as select distinct on(s.attorney_slug,s.state_code) s.attorney_slug,s.state_code,s.score,s.explanation,s.reviewed_at from public.ranking_snapshots s join public.attorneys a on a.slug=s.attorney_slug where a.published and s.reviewed_at>=now()-interval '3 months' order by s.attorney_slug,s.state_code,s.reviewed_at desc,s.id desc;
create function public.record_reviewed_ranking(p_slug text,p_state text,p_bar text,p_evidence jsonb,p_explanation text) returns numeric language plpgsql security definer set search_path='' as $$
declare points numeric; weighting jsonb;
begin
 if not public.is_directory_editor() then raise exception 'Editor access required';end if;
 if length(trim(p_explanation))<40 or p_bar !~ '^https://' then raise exception 'Provide eligibility evidence and an explanation';end if;
 if not exists(select 1 from public.attorney_evidence e where e.attorney_slug=p_slug and e.kind='bar' and e.source_url=p_bar and e.details->>'stateCode'=p_state and e.details->>'eligible'='true' and e.checked_on>=current_date-90) then raise exception 'A current reviewed bar eligibility record is required';end if;
 if (select sum(weight) from public.ranking_criteria)<>100 then raise exception 'Weights must total 100';end if;
 if exists(select 1 from public.ranking_criteria c where coalesce(p_evidence->c.key->>'source','') !~ '^https://' or jsonb_typeof(p_evidence->c.key->'fraction') is distinct from 'number' or (p_evidence->c.key->>'fraction')::numeric not between 0 and 1) then raise exception 'Evidence and fraction required for each criterion';end if;
 select round(sum(c.weight*(p_evidence->c.key->>'fraction')::numeric),1),jsonb_object_agg(c.key,c.weight) into points,weighting from public.ranking_criteria c;
 insert into public.ranking_snapshots(attorney_slug,state_code,score,explanation,evidence,bar_evidence,weights,reviewer) values(p_slug,p_state,points,p_explanation,p_evidence,p_bar,weighting,auth.uid());
 return points;
end $$;
revoke all on function public.record_reviewed_ranking(text,text,text,jsonb,text) from public,anon;
grant execute on function public.record_reviewed_ranking(text,text,text,jsonb,text) to authenticated;
do $$declare t text;begin
 foreach t in array array['states','law_firms','attorneys','attorney_evidence','editorial_content','research_candidates','profile_requests','ranking_snapshots','ranking_criteria'] loop
 execute format('alter table public.%I enable row level security',t);
 execute format('revoke all on public.%I from public,anon,authenticated',t);
 execute format('grant all on public.%I to service_role',t);
 execute format('grant select on public.%I to authenticated',t);
 execute format('create policy editor_read on public.%I for select to authenticated using ((select public.is_directory_editor()))',t);
 end loop;
 foreach t in array array['states','law_firms'] loop
 execute format('create policy public_read on public.%I for select using(true)',t);end loop;
 foreach t in array array['attorneys','editorial_content'] loop
 execute format('create policy published_read on public.%I for select using(published)',t);end loop;
 foreach t in array array['attorneys','editorial_content','research_candidates','profile_requests','ranking_criteria','attorney_evidence'] loop
 execute format('grant update on public.%I to authenticated',t);
 execute format('create policy editor_update on public.%I for update to authenticated using((select public.is_directory_editor())) with check((select public.is_directory_editor()))',t);
 end loop;
end$$;
create policy ranked_public on public.ranking_snapshots for select using(exists(select 1 from public.attorneys a where a.slug=attorney_slug and a.published));
grant select on public.attorneys,public.states,public.law_firms,public.editorial_content,public.current_rankings to anon,authenticated;
grant select(id,attorney_slug,state_code,score,reviewed_at,explanation) on public.ranking_snapshots to anon;
grant execute on function public.search_attorneys(text),public.attorney_terms(jsonb) to anon,authenticated,service_role;
grant usage,select on all sequences in schema public to service_role;
grant select on public.current_rankings to service_role;
commit;
