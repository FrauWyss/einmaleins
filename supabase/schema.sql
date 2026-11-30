-- =====================================================================
-- 1⋅1-Trainer: Datenbank-Schema für Supabase
-- Im Supabase-Dashboard unter «SQL Editor» einfügen und «Run» klicken.
-- Das Skript kann mehrfach ausgeführt werden.
-- =====================================================================

-- ---------- Hilfsfunktion: Schüler:innen-Code erzeugen ----------------
-- 6 Zeichen, ohne verwechselbare Zeichen (kein 0/O, 1/I/L)
create or replace function public.gen_student_code()
returns text
language plpgsql
as $$
declare
  alphabet text := 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
  result text := '';
  i int;
begin
  for i in 1..6 loop
    result := result || substr(alphabet, 1 + floor(random() * length(alphabet))::int, 1);
  end loop;
  return result;
end;
$$;

-- ---------- Tabellen ---------------------------------------------------
create table if not exists public.classes (
  id          uuid primary key default gen_random_uuid(),
  teacher_id  uuid not null default auth.uid() references auth.users(id) on delete cascade,
  name        text not null check (char_length(name) between 1 and 60),
  settings    jsonb not null default '{
    "reihen": [1,2,3,4,5,6,7,8,9,10,11,12,13,14,15,16,17,18,19,20],
    "lesezeit": 1,
    "tippzeit": 1,
    "zuschlag_gross": 2,
    "zuschlag_division": 0,
    "leichte_reihen": [2,5],
    "abzug_leicht": 0.5,
    "abzug_einer": 1,
    "ziel": 3,
    "ziel_streng": 5,
    "aufgaben_pro_runde": 20
  }'::jsonb,
  created_at  timestamptz not null default now()
);

create table if not exists public.students (
  id           uuid primary key default gen_random_uuid(),
  class_id     uuid not null references public.classes(id) on delete cascade,
  nickname     text not null check (char_length(nickname) between 1 and 40),
  code         text not null unique default public.gen_student_code(),
  created_at   timestamptz not null default now(),
  last_active  timestamptz
);
create index if not exists students_class_idx on public.students(class_id);
-- Avatar (Haut, Frisur, Haare, Hoodie, Brille) und Kanal (gesammelte/ausgeblendete Gegenstände, LED-Farbe)
alter table public.students add column if not exists avatar jsonb;
alter table public.students add column if not exists kanal jsonb not null default '{}'::jsonb;

-- Eine Zeile pro Schüler:in und Rechnung.
-- fact: 'm-7-8' = Reihe 7, Faktor 8, Malrechnung (7 ⋅ 8 bzw. 8 ⋅ 7)
--       'd-7-8' = Division 56 : 7 = 8 bzw. 56 : 8 = 7
-- Weitere Bereiche haben eigene Schlüssel, z. B. 'qu-13' (13²), 'pv-25-60' (25 % von 60),
-- 'ul-4.5-km-m' (4,5 km in m). Siehe js/facts.js.
create table if not exists public.fact_stats (
  student_id    uuid not null references public.students(id) on delete cascade,
  fact          text not null,
  attempts      int  not null default 0,
  correct       int  not null default 0,
  fast          int  not null default 0,
  streak        int  not null default 0,   -- richtig UND schnell in Folge
  last_correct  boolean,
  last_ms       int,
  last_seen     timestamptz,
  primary key (student_id, fact)
);
-- Stabiles Grün: eine grüne Rechnung bleibt nach einem Fehler grün,
-- erst 2 Fehler hintereinander machen sie gelb («wackelt»).
alter table public.fact_stats add column if not exists gruen boolean not null default false;
alter table public.fact_stats add column if not exists war_gruen boolean not null default false;
alter table public.fact_stats add column if not exists miss_streak int not null default 0;        -- falsch oder zu langsam in Folge
alter table public.fact_stats add column if not exists falsch_seit_gruen int not null default 0;  -- wirklich falsch, seit sie grün wurde
-- bestehende Daten übernehmen: was bisher grün war, ist jetzt «stabil grün»
update public.fact_stats f
   set gruen = true, war_gruen = true
  from public.students s join public.classes c on c.id = s.class_id
 where s.id = f.student_id and not f.war_gruen
   and f.streak >= coalesce((c.settings->>'ziel')::int, 3);

create table if not exists public.sessions (
  id          bigserial primary key,
  student_id  uuid not null references public.students(id) on delete cascade,
  started_at  timestamptz not null default now(),
  aufgaben    int not null default 0,
  richtig     int not null default 0,
  schnell     int not null default 0
);
create index if not exists sessions_student_idx on public.sessions(student_id);

-- ---------- Berechtigungen ------------------------------------------
-- Angemeldete Lehrpersonen dürfen die Tabellen grundsätzlich benutzen
-- (welche Zeilen genau, regelt die Row Level Security darunter).
-- Nicht angemeldete Besucher:innen (Schüler:innen) bekommen keinen Tabellenzugriff.
grant usage on schema public to anon, authenticated;
grant select, insert, update, delete on public.classes, public.students, public.fact_stats, public.sessions to authenticated;
grant usage, select on sequence public.sessions_id_seq to authenticated;
revoke all on public.classes, public.students, public.fact_stats, public.sessions from anon;

-- ---------- Zugriffsschutz (Row Level Security) -----------------------
-- Lehrpersonen sehen nur ihre eigenen Klassen.
-- Schüler:innen haben KEINEN direkten Tabellenzugriff, nur über die
-- Funktionen weiter unten (mit ihrem Code).
alter table public.classes    enable row level security;
alter table public.students   enable row level security;
alter table public.fact_stats enable row level security;
alter table public.sessions   enable row level security;

drop policy if exists "LP verwaltet eigene Klassen" on public.classes;
create policy "LP verwaltet eigene Klassen" on public.classes
  for all to authenticated
  using (teacher_id = auth.uid())
  with check (teacher_id = auth.uid());

drop policy if exists "LP verwaltet eigene Schüler:innen" on public.students;
create policy "LP verwaltet eigene Schüler:innen" on public.students
  for all to authenticated
  using (exists (select 1 from public.classes c where c.id = class_id and c.teacher_id = auth.uid()))
  with check (exists (select 1 from public.classes c where c.id = class_id and c.teacher_id = auth.uid()));

drop policy if exists "LP sieht Statistik eigener Klassen" on public.fact_stats;
create policy "LP sieht Statistik eigener Klassen" on public.fact_stats
  for all to authenticated
  using (exists (select 1 from public.students s join public.classes c on c.id = s.class_id
                 where s.id = student_id and c.teacher_id = auth.uid()));

drop policy if exists "LP sieht Runden eigener Klassen" on public.sessions;
create policy "LP sieht Runden eigener Klassen" on public.sessions
  for all to authenticated
  using (exists (select 1 from public.students s join public.classes c on c.id = s.class_id
                 where s.id = student_id and c.teacher_id = auth.uid()));

-- ---------- Funktionen für Schüler:innen (Login per Code) -------------

-- Anmelden: liefert Name, Klasse und Einstellungen
create or replace function public.student_login(p_code text)
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  r record;
begin
  select s.id, s.nickname, s.avatar, s.kanal, c.name as class_name, c.settings
    into r
    from students s join classes c on c.id = s.class_id
   where s.code = upper(trim(p_code));
  if not found then
    return null;
  end if;
  update students set last_active = now() where id = r.id;
  return json_build_object('nickname', r.nickname, 'class_name', r.class_name, 'settings', r.settings,
                           'avatar', r.avatar, 'kanal', r.kanal);
end;
$$;

-- Eigene Statistik laden
create or replace function public.student_stats(p_code text)
returns json
language sql
security definer
set search_path = public
as $$
  select coalesce(json_agg(json_build_object(
           'fact', f.fact, 'attempts', f.attempts, 'correct', f.correct, 'fast', f.fast,
           'streak', f.streak, 'last_correct', f.last_correct, 'last_ms', f.last_ms,
           'last_seen', f.last_seen, 'gruen', f.gruen, 'war_gruen', f.war_gruen,
           'miss_streak', f.miss_streak, 'falsch_seit_gruen', f.falsch_seit_gruen)), '[]'::json)
    from fact_stats f
    join students s on s.id = f.student_id
   where s.code = upper(trim(p_code));
$$;

-- Ergebnisse einer Runde speichern.
-- p_results: [{"fact":"m-7-8","correct":true,"ms":2310,"flip":false}, {"fact":"qu-13","correct":true,"ms":3100,"limit":6}, ...]
-- Ob eine Antwort «schnell» war, entscheidet der Server anhand des Zeitlimits der Klasse.
create or replace function public.student_submit(p_code text, p_results jsonb)
returns json
language plpgsql
security definer
set search_path = public
as $$
declare
  v_student uuid;
  v_settings jsonb;
  item jsonb;
  v_fact text;
  v_correct boolean;
  v_ms int;
  v_reihe int;
  v_faktor int;
  v_answer int;
  v_limit numeric;
  v_fast boolean;
  r_f record;
  v_ziel int;
  v_ziel_f int;
  n_streak int;
  n_miss int;
  n_gruen boolean;
  n_war boolean;
  n_falsch int;
  n_total int := 0;
  n_correct int := 0;
  n_fast int := 0;
begin
  select s.id, c.settings into v_student, v_settings
    from students s join classes c on c.id = s.class_id
   where s.code = upper(trim(p_code));
  if v_student is null then
    raise exception 'Unbekannter Code';
  end if;

  v_ziel := greatest(coalesce((v_settings->>'ziel')::int, 3), 1);

  if jsonb_typeof(p_results) <> 'array' or jsonb_array_length(p_results) > 100 then
    raise exception 'Ungültige Daten';
  end if;

  for item in select * from jsonb_array_elements(p_results) loop
    v_fact := item->>'fact';
    if v_fact is null then
      continue;
    end if;
    v_correct := coalesce((item->>'correct')::boolean, false);
    v_ms := least(greatest(coalesce((item->>'ms')::int, 600000), 0), 600000);
    if v_fact ~ '^[a-z]{2}-[0-9a-z._-]{1,24}$' then
      -- weitere Bereiche (Quadratzahlen, Prozente, Masse …): Zeitlimit kommt aus der App, 1 bis 60 Sek.
      v_limit := round(least(greatest(coalesce((item->>'limit')::numeric, 5), 1), 60), 1);
    elsif v_fact !~ '^[md]-([1-9]|1[0-9]|20)-([1-9]|10)$' then
      continue;
    else
    v_reihe := split_part(v_fact, '-', 2)::int;
    v_faktor := split_part(v_fact, '-', 3)::int;
    -- Zeitlimit = Lesezeit + Ziffern des Resultats ⋅ Tippzeit (+ Zuschläge)
    v_answer := case
      when left(v_fact, 1) = 'm' then v_reihe * v_faktor
      when coalesce((item->>'flip')::boolean, false) then v_reihe
      else v_faktor end;
    v_limit := coalesce((v_settings->>'lesezeit')::numeric, 1)
             + length(v_answer::text) * coalesce((v_settings->>'tippzeit')::numeric, 1);
    if v_reihe = 1 or v_faktor = 1 then
      -- Faktor 1: nichts zu rechnen, keine Zuschläge, Abzug für die 1er-Reihe
      v_limit := v_limit - coalesce((v_settings->>'abzug_einer')::numeric, 1);
    elsif v_reihe > 10 then
      v_limit := v_limit + coalesce((v_settings->>'zuschlag_gross')::numeric, 2);
    end if;
    if left(v_fact, 1) = 'd' and v_reihe <> 1 and v_faktor <> 1 then
      v_limit := v_limit + coalesce((v_settings->>'zuschlag_division')::numeric, 0);
    end if;
    -- leichte Reihen (z. B. 1er, 2er, 5er) im kleinen 1⋅1 gehen schneller
    if v_reihe <= 10 and v_reihe <> 1 and v_faktor <> 1 and coalesce(v_settings->'leichte_reihen', '[1,2,5]'::jsonb) @> any (array[to_jsonb(v_reihe), to_jsonb(v_faktor)]) then
      v_limit := v_limit - coalesce((v_settings->>'abzug_leicht')::numeric, 0.5);
    end if;
    v_limit := greatest(v_limit, 1);
    v_limit := round(v_limit, 1);
    end if;
    v_fast := v_correct and v_ms <= v_limit * 1000;
    -- Aufgabentypen mit neuen Zahlen (z. B. 'np-t5', 'ul-t-km-m') und Primzahlen (Ja/Nein) brauchen mehr Treffer in Folge
    v_ziel_f := v_ziel;
    if v_fact ~ '^[a-z]{2}-t' or v_fact like 'pr-%' then
      v_ziel_f := greatest(v_ziel, coalesce((v_settings->>'ziel_streng')::int, 5));
    end if;

    -- bisherigen Stand holen und neuen Stand berechnen
    select * into r_f from fact_stats where student_id = v_student and fact = v_fact for update;
    n_streak := case when v_fast then coalesce(r_f.streak, 0) + 1 else 0 end;
    n_miss   := case when v_fast then 0 else coalesce(r_f.miss_streak, 0) + 1 end;
    n_gruen  := coalesce(r_f.gruen, false);
    n_war    := coalesce(r_f.war_gruen, false);
    n_falsch := coalesce(r_f.falsch_seit_gruen, 0);
    if v_fast and n_streak >= v_ziel_f then
      n_gruen := true; n_war := true; n_falsch := 0;    -- grün (bzw. erneut bestätigt)
    end if;
    if not v_correct and n_war then
      n_falsch := n_falsch + 1;                         -- Fehler seit grün
    end if;
    if not v_fast and n_gruen and n_miss >= 2 then
      n_gruen := false;                                 -- 2x hintereinander daneben: wackelt (gelb)
    end if;

    insert into fact_stats as f (student_id, fact, attempts, correct, fast, streak, last_correct, last_ms, last_seen,
                                 gruen, war_gruen, miss_streak, falsch_seit_gruen)
    values (v_student, v_fact, 1, v_correct::int, v_fast::int, n_streak, v_correct, v_ms, now(),
            n_gruen, n_war, n_miss, n_falsch)
    on conflict (student_id, fact) do update set
      attempts          = f.attempts + 1,
      correct           = f.correct + v_correct::int,
      fast              = f.fast + v_fast::int,
      streak            = excluded.streak,
      last_correct      = excluded.last_correct,
      last_ms           = excluded.last_ms,
      last_seen         = excluded.last_seen,
      gruen             = excluded.gruen,
      war_gruen         = excluded.war_gruen,
      miss_streak       = excluded.miss_streak,
      falsch_seit_gruen = excluded.falsch_seit_gruen;

    n_total := n_total + 1;
    n_correct := n_correct + v_correct::int;
    n_fast := n_fast + v_fast::int;
  end loop;

  if n_total > 0 then
    insert into sessions (student_id, aufgaben, richtig, schnell)
    values (v_student, n_total, n_correct, n_fast);
    update students set last_active = now() where id = v_student;
  end if;

  return json_build_object('aufgaben', n_total, 'richtig', n_correct, 'schnell', n_fast);
end;
$$;

-- Übungstage der letzten 120 Tage (für Live-Tage und Treue-Bonus)
create or replace function public.student_sessions(p_code text)
returns json
language sql
security definer
set search_path = public
as $$
  select coalesce(json_agg(json_build_object('started_at', x.started_at, 'aufgaben', x.aufgaben) order by x.started_at), '[]'::json)
    from sessions x
    join students s on s.id = x.student_id
   where s.code = upper(trim(p_code))
     and x.started_at > now() - interval '120 days';
$$;

-- Avatar und Kanal speichern
create or replace function public.student_save_profile(p_code text, p_avatar jsonb, p_kanal jsonb)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_avatar is not null and (jsonb_typeof(p_avatar) <> 'object' or length(p_avatar::text) > 500) then
    raise exception 'Ungültiger Avatar';
  end if;
  if p_kanal is not null and (jsonb_typeof(p_kanal) <> 'object' or length(p_kanal::text) > 20000) then
    raise exception 'Ungültige Kanal-Daten';
  end if;
  update students
     set avatar = coalesce(p_avatar, avatar),
         kanal  = coalesce(p_kanal, kanal)
   where code = upper(trim(p_code));
  return found;
end;
$$;

revoke all on function public.student_sessions(text) from public;
revoke all on function public.student_save_profile(text, jsonb, jsonb) from public;
grant execute on function public.student_sessions(text) to anon, authenticated;
grant execute on function public.student_save_profile(text, jsonb, jsonb) to anon, authenticated;

revoke all on function public.student_login(text) from public;
revoke all on function public.student_stats(text) from public;
revoke all on function public.student_submit(text, jsonb) from public;
grant execute on function public.student_login(text) to anon, authenticated;
grant execute on function public.student_stats(text) to anon, authenticated;
grant execute on function public.student_submit(text, jsonb) to anon, authenticated;
