-- CIMA Revision Hub schema. Run once in the Supabase SQL Editor.
-- ids are client-generated short strings (uid()); ordering uses created/pos.

create table competencies (
  id text primary key,
  user_id uuid not null default auth.uid(),
  name text not null,
  created bigint not null
);

create table skillsets (
  id text primary key,
  user_id uuid not null default auth.uid(),
  competency_id text not null references competencies(id) on delete cascade,
  name text not null,
  notes text not null default '',
  created bigint not null
);

create table cards (
  id text primary key,
  user_id uuid not null default auth.uid(),
  skillset_id text not null references skillsets(id) on delete cascade,
  front text not null default '',
  back text not null default '',
  type text not null default 'Fact',
  subtopic text not null default '',
  repetitions integer not null default 0,
  ease double precision not null default 2.5,
  ivl double precision not null default 0,
  due bigint,
  pos double precision not null default 0,
  created bigint not null
);

create table exercises (
  id text primary key,
  user_id uuid not null default auth.uid(),
  skillset_id text not null references skillsets(id) on delete cascade,
  ex jsonb not null,
  status text not null default 'todo',
  pos double precision not null default 0,
  created bigint not null
);

alter table competencies enable row level security;
alter table skillsets enable row level security;
alter table cards enable row level security;
alter table exercises enable row level security;

create policy "own rows" on competencies for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own rows" on skillsets for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own rows" on cards for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());
create policy "own rows" on exercises for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());

-- Added Phase 3: "report bad card/exercise" — flagged AI output kept for prompt tuning.
-- If the tables above already exist, run just this block.
create table reports (
  id text primary key,
  user_id uuid not null default auth.uid(),
  kind text not null,            -- 'card' | 'exercise'
  item_id text not null,
  skillset_name text not null default '',
  snapshot jsonb not null,       -- full content at the time of the report; no FK so
  reason text not null default '',  -- reports survive regeneration/deletion
  created bigint not null
);
alter table reports enable row level security;
create policy "own rows" on reports for all
  using (user_id = auth.uid()) with check (user_id = auth.uid());
