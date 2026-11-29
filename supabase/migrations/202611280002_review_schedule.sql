begin;
create extension if not exists pg_cron;
create function directory_private.queue_stale_profiles() returns integer language plpgsql security definer set search_path='' as $$
declare n integer;
begin
 insert into public.research_candidates(key,record)
 select 'refresh:'||slug||':'||to_char(current_date,'YYYY-MM'),profile||jsonb_build_object('reviewReason','Recheck dated professional sources','attorneySlug',slug)
 from public.attorneys where published and (profile->>'checkedAt')::date<=current_date-90
 on conflict do nothing;
 get diagnostics n=row_count;return n;
end $$;
revoke all on function directory_private.queue_stale_profiles() from public;
select cron.schedule('directory-source-reverification','20 8 1 * *','select directory_private.queue_stale_profiles()');
create function public.set_ranking_weights(p_weights jsonb) returns void language plpgsql security definer set search_path='' as $$
begin
 if not public.is_directory_editor() then raise exception 'Editor required';end if;
 lock table public.ranking_criteria in exclusive mode;
 if exists(select 1 from public.ranking_criteria where not(p_weights ? key) or jsonb_typeof(p_weights->key)<>'number' or (p_weights->>key)::numeric<>trunc((p_weights->>key)::numeric)) then raise exception 'Provide each weight as an integer';end if;
 update public.ranking_criteria set weight=(p_weights->>key)::int;
 if(select sum(weight) from public.ranking_criteria)<>100 then raise exception 'Weights must total 100';end if;
end $$;
revoke all on function public.set_ranking_weights(jsonb) from public,anon;
grant execute on function public.set_ranking_weights(jsonb) to authenticated;
revoke update on public.ranking_criteria from authenticated;
commit;
