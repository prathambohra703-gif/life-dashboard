-- Life Dashboard: Fitbit sync (iPhone Shortcut -> dashboard). Paste this whole file into Supabase > SQL Editor > Run. Safe to run twice.
-- Needs the main database file (1-database.sql) already run, because it uses public.service_put.

-- Fitbit sync: the iPhone Shortcut posts to the remind function (?health=<secret link token>), which calls this.
-- The link token lives in meta 'health-link' {token, at}. Not callable from the app. Returns null for an unknown token.
create index if not exists records_health_token on public.records ((flat->>'token')) where col = 'meta' and id = 'health-link';

create or replace function public.service_health(p_token text, p_payload jsonb)
returns jsonb language plpgsql security definer set search_path = public as $$
declare
  uid uuid; em text; tz text := 'Asia/Kolkata'; today date := (now() at time zone 'Asia/Kolkata')::date;
  nowms numeric := floor(extract(epoch from clock_timestamp()) * 1000);
  d jsonb; w jsonb; dt date; ds text; cur public.records%rowtype; data jsonb; keys jsonb; fitkeys jsonb; fitat numeric;
  v numeric; n_d int := 0; n_w int := 0; wid text; typ text; nm text; st text; mn numeric; km numeric; kc numeric;
begin
  if p_token is null or p_token !~ '^[A-Za-z0-9_-]{20,64}$' then return null; end if;
  select t.user_id into uid from public.records t
    where t.col = 'meta' and t.id = 'health-link' and t.flat->>'token' = p_token and not (t.flat ? '$del') limit 1;
  if uid is null then return null; end if;
  select u.email into em from auth.users u where u.id = uid;
  if em is null or jsonb_typeof(p_payload) is distinct from 'object' then return jsonb_build_object('ok', false, 'error', 'bad payload'); end if;

  for d in select value from jsonb_array_elements(case when jsonb_typeof(p_payload->'days') = 'array' then p_payload->'days' else '[]'::jsonb end) loop
    continue when jsonb_typeof(d) is distinct from 'object';
    ds := d->>'date';
    continue when ds is null or ds !~ '^\d{4}-\d{2}-\d{2}$';
    begin dt := ds::date; exception when others then continue; end;
    continue when dt > today or dt < today - 14;
    data := '{}'::jsonb; keys := '[]'::jsonb;
    if jsonb_typeof(d->'steps') = 'number' then v := (d->>'steps')::numeric;
      if v between 0 and 100000 then data := data || jsonb_build_object('steps', round(v)); keys := keys || '"steps"'; end if; end if;
    if jsonb_typeof(d->'sleepMin') = 'number' then v := (d->>'sleepMin')::numeric;
      if v between 0 and 1000 then data := data || jsonb_build_object('sleepMin', round(v)); keys := keys || '"sleepMin"'; end if; end if;
    if jsonb_typeof(d->'restHR') = 'number' then v := (d->>'restHR')::numeric;
      if v between 25 and 150 then data := data || jsonb_build_object('restHR', round(v)); keys := keys || '"restHR"'; end if; end if;
    if jsonb_typeof(d->'activeKcal') = 'number' then v := (d->>'activeKcal')::numeric;
      if v between 0 and 10000 then data := data || jsonb_build_object('activeKcal', round(v)); keys := keys || '"activeKcal"'; end if; end if;
    select * into cur from public.records t where t.user_id = uid and t.col = 'days' and t.id = ds;
    fitkeys := coalesce(case when found then cur.flat->('fit' || chr(9) || 'keys') end, '[]'::jsonb);
    if jsonb_typeof(fitkeys) is distinct from 'array' then fitkeys := '[]'::jsonb; end if;
    -- The Shortcut runs whenever he opens an app, so the same date can arrive many times a day with rolling 24-hour
    -- numbers. Steps keep the highest count seen for a date (today's count only grows; the Shortcut sends today's steps so far, 7 Dec 2026).
    -- The first sync for a date keeps resting HR and active energy. Sleep: the latest value of 30 minutes or more always replaces
    -- the stored one (the morning run is the right one); a value under 30 (e.g. 0 from a run before he wakes) is ignored.
    if found then
      if fitkeys ? 'steps' and data ? 'steps' and coalesce((cur.flat->>'steps')::numeric, 0) >= (data->>'steps')::numeric then data := data - 'steps'; end if;
      if fitkeys ? 'restHR' and cur.flat->>'restHR' is not null then data := data - 'restHR'; end if;
      if fitkeys ? 'activeKcal' and cur.flat->>'activeKcal' is not null then data := data - 'activeKcal'; end if;
    end if;
    if data ? 'sleepMin' and (data->>'sleepMin')::numeric < 30 then data := data - 'sleepMin'; end if;
    -- service_put stamps every key of one call with the same time, so compare against the key time of fit/at
    fitat := coalesce(case when found then (cur.ft->>('fit' || chr(9) || 'at'))::numeric end, 0);
    if jsonb_typeof(d->'weight') = 'number' then v := (d->>'weight')::numeric;
      -- his own weight wins: skip when the day has one that health did not write, or that he changed after the last health write
      if v between 25 and 250 and not (found and cur.flat->>'weight' is not null
          and (not (fitkeys ? 'weight') or coalesce((cur.ft->>'weight')::numeric, 0) > fitat)) then
        data := data || jsonb_build_object('weight', round(v, 1)); keys := keys || '"weight"';
      end if;
    end if;
    if data = '{}'::jsonb then n_d := n_d + case when keys <> '[]'::jsonb then 1 else 0 end; continue; end if;
    select coalesce(jsonb_agg(x), '[]'::jsonb) into keys from jsonb_object_keys(data) x;
    select coalesce(jsonb_agg(distinct x), '[]'::jsonb) into fitkeys from jsonb_array_elements_text(fitkeys || keys) x;
    data := data || jsonb_build_object('fit' || chr(9) || 'at', nowms, 'fit' || chr(9) || 'keys', fitkeys);
    perform public.service_put(em, 'days', ds, data);
    n_d := n_d + 1;
  end loop;

  for w in select value from jsonb_array_elements(case when jsonb_typeof(p_payload->'workouts') = 'array' then p_payload->'workouts' else '[]'::jsonb end) loop
    continue when jsonb_typeof(w) is distinct from 'object';
    typ := btrim(w->>'type'); st := w->>'start';
    continue when typ is null or typ = '' or st is null or st !~ '^\d{4}-\d{2}-\d{2}';
    ds := left(st, 10);
    begin dt := ds::date; exception when others then continue; end;
    continue when dt > today or dt < today - 14;
    continue when jsonb_typeof(w->'min') is distinct from 'number';
    mn := (w->>'min')::numeric;
    continue when not (mn between 1 and 1440);
    km := case when jsonb_typeof(w->'km') = 'number' then (w->>'km')::numeric end;
    kc := case when jsonb_typeof(w->'kcal') = 'number' then (w->>'kcal')::numeric end;
    wid := 'fit-' || ds || '-' || left(md5(typ || st), 12);
    -- a workout he deleted stays deleted: any existing row, even a soft-deleted one, blocks it
    continue when exists (select 1 from public.records t where t.user_id = uid and t.col = 'entries' and t.id = wid);
    nm := case lower(typ) when 'running' then 'Run' when 'walking' then 'Walk' when 'swimming' then 'Swim' when 'cycling' then 'Cycle'
      when 'soccer' then 'Football' when 'football' then 'Football' when 'pickleball' then 'Pickleball' when 'badminton' then 'Badminton'
      when 'yoga' then 'Yoga' when 'functional strength training' then 'Home workout' when 'traditional strength training' then 'Home workout'
      else left(typ, 40) end;
    data := jsonb_build_object('type', 'activity', 'date', ds, 'name', nm, 'min', round(mn, 2), 'sec', round(mn * 60), 'src', 'fitbit', 'ts', nowms);
    if km > 0 and km <= 500 then data := data || jsonb_build_object('km', round(km, 2)); end if;
    if kc > 0 and kc <= 10000 then data := data || jsonb_build_object('kcal', round(kc)); end if;
    perform public.service_put(em, 'entries', wid, data);
    n_w := n_w + 1;
  end loop;

  if n_d = 0 and n_w = 0 then
    return jsonb_build_object('ok', false, 'error', 'Nothing saved. Dates must be yyyy-MM-dd, within the last 14 days, and numbers must be in range.');
  end if;
  perform public.service_put(em, 'meta', 'agent-fitbit', jsonb_build_object('at', nowms, 'ok', true,
    'summary', 'Synced ' || n_d || case when n_d = 1 then ' day' else ' days' end || case when n_w > 0 then ' and ' || n_w || case when n_w = 1 then ' workout' else ' workouts' end else '' end));
  return jsonb_build_object('ok', true, 'days', n_d, 'workouts', n_w);
end $$;
revoke all on function public.service_health(text, jsonb) from public, anon, authenticated;
grant execute on function public.service_health(text, jsonb) to service_role;
