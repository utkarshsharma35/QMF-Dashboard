-- Run once in Supabase Dashboard → SQL Editor.
create table if not exists public.qmf_audits (
  id bigint generated always as identity primary key,
  audit_key text not null unique,
  counsellor text not null,
  team_lead text not null,
  audit_date date not null,
  call_reference text,
  call_scenario text,
  score_percent numeric(6,2) not null check (score_percent >= 0 and score_percent <= 100),
  source_file text,
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now()
);

alter table public.qmf_audits enable row level security;

-- One shared team workspace: any signed-in user can read and add audit records.
create policy "Signed-in team can read audits"
  on public.qmf_audits for select to authenticated using (true);
create policy "Signed-in team can add audits"
  on public.qmf_audits for insert to authenticated with check (auth.uid() = created_by);

grant usage on schema public to authenticated;
grant select, insert on public.qmf_audits to authenticated;
grant usage, select on sequence public.qmf_audits_id_seq to authenticated;
