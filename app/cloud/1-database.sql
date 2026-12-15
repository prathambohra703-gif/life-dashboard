-- Life Dashboard: cloud database. Paste this whole file into Supabase > SQL Editor > Run. Safe to run twice.

create sequence if not exists public.records_seq;

create table if not exists public.records (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  col text not null,
  id text not null,
  flat jsonb not null default '{}'::jsonb,   -- field path -> value ("$del": true marks a soft delete)
  ft jsonb not null default '{}'::jsonb,     -- field path -> time it was last changed (ms)
  seq bigint not null,
  updated_at timestamptz not null default now(),
  primary key (user_id, col, id)
);
create index if not exists records_user_seq on public.records (user_id, seq);

create table if not exists public.push_subs (
  user_id uuid not null default auth.uid() references auth.users(id) on delete cascade,
  endpoint text primary key,
  p256dh text not null,
  auth text not null,
  label text,
  created_at timestamptz not null default now()
);
create table if not exists public.push_log (
  user_id uuid not null,
  key text not null,
  sent_at timestamptz not null default now(),
  primary key (user_id, key)
);

alter table public.records enable row level security;
alter table public.push_subs enable row level security;
alter table public.push_log enable row level security;

drop policy if exists "own records" on public.records;
create policy "own records" on public.records for all using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "own subs" on public.push_subs;
create policy "own subs" on public.push_subs for all using (user_id = auth.uid()) with check (user_id = auth.uid());
-- push_log has no policy on purpose: only the reminder function (service role) touches it.

-- Push changes. Each field keeps the newest value across devices; nothing is replaced wholesale.
create or replace function public.push_records(recs jsonb)
returns table (col text, id text, flat jsonb, ft jsonb, seq bigint)
language plpgsql security invoker set search_path = public as $$
#variable_conflict use_column
declare
  r jsonb; cur public.records%rowtype; nf jsonb; nt jsonb; k text; uid uuid := auth.uid();
  rf jsonb; rt jsonb;
begin
  if uid is null then raise exception 'Not signed in'; end if;
  for r in select value from jsonb_array_elements(recs) loop
    rf := coalesce(r->'flat', '{}'::jsonb); rt := coalesce(r->'ft', '{}'::jsonb);
    select * into cur from public.records t
      where t.user_id = uid and t.col = r->>'col' and t.id = r->>'id' for update;
    if not found then
      insert into public.records (user_id, col, id, flat, ft, seq)
        values (uid, r->>'col', r->>'id', rf, rt, nextval('public.records_seq'));
    else
      nf := cur.flat; nt := cur.ft;
      for k in select jsonb_object_keys(rt) loop
        if coalesce((rt->>k)::numeric, 0) > coalesce((nt->>k)::numeric, -1) then
          nt := jsonb_set(nt, array[k], rt->k, true);
          if rf ? k then nf := jsonb_set(nf, array[k], rf->k, true); else nf := nf - k; end if;
        end if;
      end loop;
      for k in select jsonb_object_keys(rf) loop
        if not (nt ? k) and not (nf ? k) then nf := jsonb_set(nf, array[k], rf->k, true); end if;
      end loop;
      if nf is distinct from cur.flat or nt is distinct from cur.ft then
        update public.records t set flat = nf, ft = nt, seq = nextval('public.records_seq'), updated_at = now()
          where t.user_id = uid and t.col = cur.col and t.id = cur.id;
      end if;
    end if;
    return query select t.col, t.id, t.flat, t.ft, t.seq from public.records t
      where t.user_id = uid and t.col = r->>'col' and t.id = r->>'id';
  end loop;
end $$;

create or replace function public.pull_records(since bigint default 0, lim int default 500)
returns table (col text, id text, flat jsonb, ft jsonb, seq bigint)
language sql security invoker set search_path = public as $$
  select t.col, t.id, t.flat, t.ft, t.seq from public.records t
  where t.user_id = auth.uid() and t.seq > since order by t.seq limit lim;
$$;

create or replace function public.save_push_sub(endpoint text, p256dh text, auth text, label text default null)
returns void language sql security invoker set search_path = public as $$
  insert into public.push_subs (endpoint, p256dh, auth, label) values (endpoint, p256dh, auth, label)
  on conflict (endpoint) do update set p256dh = excluded.p256dh, auth = excluded.auth, label = excluded.label, user_id = auth.uid();
$$;

create or replace function public.drop_push_sub(endpoint text)
returns void language sql security invoker set search_path = public as $$
  delete from public.push_subs s where s.endpoint = drop_push_sub.endpoint and s.user_id = auth.uid();
$$;

grant execute on function public.push_records(jsonb), public.pull_records(bigint,int),
  public.save_push_sub(text,text,text,text), public.drop_push_sub(text) to authenticated;

-- Used only by the Google Drive backup script (service key). Not callable from the app.
create or replace function public.service_put(p_email text, p_col text, p_id text, p_data jsonb)
returns void language plpgsql security definer set search_path = public as $$
declare uid uuid; now_ms numeric := floor(extract(epoch from clock_timestamp()) * 1000); nt jsonb := '{}'::jsonb; k text;
begin
  select u.id into uid from auth.users u where lower(u.email) = lower(p_email);
  if uid is null then raise exception 'No user with that email'; end if;
  for k in select jsonb_object_keys(p_data) loop nt := jsonb_set(nt, array[k], to_jsonb(now_ms), true); end loop;
  insert into public.records as r (user_id, col, id, flat, ft, seq)
    values (uid, p_col, p_id, p_data, nt, nextval('public.records_seq'))
  on conflict (user_id, col, id) do update
    set flat = r.flat || excluded.flat, ft = r.ft || excluded.ft, seq = nextval('public.records_seq'), updated_at = now();
end $$;

create or replace function public.service_export(p_email text)
returns table (col text, id text, flat jsonb, ft jsonb)
language sql security definer set search_path = public as $$
  select t.col, t.id, t.flat, t.ft from public.records t
  join auth.users u on u.id = t.user_id where lower(u.email) = lower(p_email) order by t.col, t.id;
$$;

revoke all on function public.service_put(text,text,text,jsonb), public.service_export(text) from public, anon, authenticated;
grant execute on function public.service_put(text,text,text,jsonb), public.service_export(text) to service_role;

-- Calendar feed: the remind function looks up whose feed a secret link belongs to. Not callable from the app.
create index if not exists records_cal_token on public.records ((flat->>'token')) where col = 'meta' and id = 'calendar';
create or replace function public.service_calendar(p_token text)
returns jsonb language sql stable security definer set search_path = public as $$
  select t.flat from public.records t
  where t.col = 'meta' and t.id = 'calendar' and length(coalesce(p_token, '')) >= 20
    and t.flat->>'token' = p_token and not (t.flat ? '$del')
  limit 1;
$$;
revoke all on function public.service_calendar(text) from public, anon, authenticated;
grant execute on function public.service_calendar(text) to service_role;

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
