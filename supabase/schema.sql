-- ASSAY schema. Apply with: supabase db push, or paste into the SQL editor.

create table artists (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  ig_handle text,
  tiktok_handle text,
  other_links jsonb default '[]',
  stage text not null default 'LEAD'
    check (stage in ('LEAD','CONTACTED','ORDER','ISSUED','REGISTERED','PAYING','LAPSED')),
  channel text check (channel in ('IG','TIKTOK','REFERRAL','OTHER')),
  created_at timestamptz not null default now()
);

create table notes (
  id uuid primary key default gen_random_uuid(),
  artist_id uuid not null references artists(id),
  body text not null,
  created_at timestamptz not null default now()
);

-- works.id is the certificate ID (AY-…) once issued; drafts carry a
-- DRAFT-{uuid} id that is replaced at issue (FKs cascade the update).
create table works (
  id text primary key,
  draft_id uuid unique default gen_random_uuid(),
  artist_id uuid not null references artists(id),
  payload jsonb not null,
  payload_hash text,
  title text not null,
  year int not null,
  status text not null default 'DRAFT'
    check (status in ('DRAFT','ISSUED','REGISTERED')),
  is_public boolean not null default false,
  image_path text,
  superseded_by text references works(id) on update cascade,
  issued_at timestamptz,
  registered_at timestamptz,
  created_at timestamptz not null default now()
);

create table payments (
  id uuid primary key default gen_random_uuid(),
  artist_id uuid references artists(id),
  work_id text references works(id) on update cascade,
  product text not null,
  amount_cents int not null,
  currency text not null default 'USD',
  kind text not null check (kind in ('FLOOR','UPSIDE')),
  status text not null default 'PENDING' check (status in ('PENDING','COLLECTED')),
  due_at date,
  collected_at date,
  note text,
  created_at timestamptz not null default now()
);

create table log_entries (
  id uuid primary key default gen_random_uuid(),
  kind text not null check (kind in ('TASK','DECISION','FLAG')),
  body text not null,
  status text not null default 'OPEN' check (status in ('OPEN','DONE')),
  created_at timestamptz not null default now(),
  done_at timestamptz
);

create table settings (
  key text primary key,
  value jsonb not null
);

create table verify_hits (
  id bigint generated always as identity primary key,
  work_id text references works(id) on update cascade,
  ts timestamptz not null default now(),
  referrer text
);

-- Indexes for the queries the console runs constantly: Pulse gate windows,
-- per-artist detail views, and per-work verify counts.
create index works_artist_id_idx on works (artist_id);
create index works_issued_at_idx on works (issued_at);
create index works_registered_at_idx on works (registered_at);
create index notes_artist_created_idx on notes (artist_id, created_at desc);
create index payments_artist_id_idx on payments (artist_id);
create index payments_status_collected_idx on payments (status, collected_at);
create index verify_hits_work_ts_idx on verify_hits (work_id, ts desc);
create index verify_hits_ts_idx on verify_hits (ts);

-- ---------------------------------------------------------------------------
-- Row Level Security. One operator, one public read path, nothing else.
-- The console signs in as the owner (authenticated role); the middleware and
-- every server action reject any session whose email is not OWNER_EMAIL, so
-- "authenticated" here means the owner. verify_hits is written by the
-- service role only (server-side inserts from the verification page).
-- ---------------------------------------------------------------------------

alter table artists enable row level security;
alter table notes enable row level security;
alter table works enable row level security;
alter table payments enable row level security;
alter table log_entries enable row level security;
alter table settings enable row level security;
alter table verify_hits enable row level security;

-- Public verification: anonymous readers see registered works only.
create policy "anon reads public works" on works
  for select to anon
  using (is_public = true);

-- Owner console: full access for the authenticated operator.
create policy "owner reads works" on works
  for select to authenticated using (true);
create policy "owner writes works" on works
  for insert to authenticated with check (true);
create policy "owner updates works" on works
  for update to authenticated using (true);
create policy "owner deletes draft works" on works
  for delete to authenticated using (status = 'DRAFT');

create policy "owner all artists" on artists
  for all to authenticated using (true) with check (true);
create policy "owner all notes" on notes
  for all to authenticated using (true) with check (true);
create policy "owner all payments" on payments
  for all to authenticated using (true) with check (true);
create policy "owner all log_entries" on log_entries
  for all to authenticated using (true) with check (true);
create policy "owner all settings" on settings
  for all to authenticated using (true) with check (true);

create policy "owner reads verify_hits" on verify_hits
  for select to authenticated using (true);
-- No anon/authenticated insert policy on verify_hits: service role only.

-- ---------------------------------------------------------------------------
-- Storage: public bucket for artwork images (read-only to the public;
-- writes go through the console's server actions via service role).
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'artworks', 'artworks', true,
  10485760, -- 10 MB, matched by the server action's own check
  array['image/jpeg','image/png','image/webp']
)
on conflict (id) do nothing;

create policy "public reads artworks" on storage.objects
  for select to anon, authenticated
  using (bucket_id = 'artworks');

-- ---------------------------------------------------------------------------
-- Seed: one demo artist, one registered demo work.
-- The ID below is the real content-derived ID for this payload
-- (see lib/certificate-id.ts).
-- ---------------------------------------------------------------------------

insert into artists (id, name, ig_handle, stage, channel)
values (
  '00000000-0000-4000-8000-000000000001',
  'Mara Voss',
  'maravoss.studio',
  'REGISTERED',
  'IG'
);

insert into works (
  id, artist_id, payload, payload_hash, title, year,
  status, is_public, issued_at, registered_at
)
values (
  'AY-0AB0-6B84-560C-C152',
  '00000000-0000-4000-8000-000000000001',
  '{"artist":"Mara Voss","title":"Standing Water","year":2025,"medium":"Oil on linen","dimensions_cm":"45.0 × 60.0","edition":"Unique","date_of_issue":"2026-01-12"}',
  '0ab06b84560cc152',
  'Standing Water',
  2025,
  'REGISTERED',
  true,
  '2026-01-12T10:00:00Z',
  '2026-01-12T10:05:00Z'
);
