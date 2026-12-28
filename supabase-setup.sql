-- Run once in Supabase Dashboard → SQL Editor.
create table if not exists public.qmf_audits (
  id bigint generated always as identity primary key,
  audit_key text not null unique,
  counsellor text not null,
  team_lead text not null,
  audit_date date not null,
  call_reference text,
  call_scenario text,
  auditor_name text,
  date_of_call date,
  score_percent numeric(6,2) not null check (score_percent >= -100 and score_percent <= 100),
  ztp_breach boolean not null default false,
  ztp_checks jsonb,
  audit_answers jsonb,
  voice_of_customer text,
  areas_of_improvement text,
  source_file text,
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now()
);

-- Safe migration for an existing dashboard table. The app uses these fields
-- for audits created directly in the browser; uploaded workbooks may leave
-- the detailed answers empty.
alter table public.qmf_audits add column if not exists date_of_call date;
alter table public.qmf_audits add column if not exists auditor_name text;
alter table public.qmf_audits add column if not exists ztp_breach boolean not null default false;
alter table public.qmf_audits add column if not exists ztp_checks jsonb;
alter table public.qmf_audits add column if not exists audit_answers jsonb;
alter table public.qmf_audits add column if not exists voice_of_customer text;
alter table public.qmf_audits add column if not exists areas_of_improvement text;
-- The QMF's fatal deductions can produce a negative score.
alter table public.qmf_audits drop constraint if exists qmf_audits_score_percent_check;
alter table public.qmf_audits add constraint qmf_audits_score_percent_check
  check (score_percent >= -100 and score_percent <= 100);

create table if not exists public.qmf_directory (
  counsellor text primary key,
  team_lead text not null,
  status text not null default 'Active'
);
alter table public.qmf_directory enable row level security;
drop policy if exists "Signed-in team can read directory" on public.qmf_directory;
create policy "Signed-in team can read directory"
  on public.qmf_directory for select to authenticated using (true);
grant select on public.qmf_directory to authenticated;

insert into public.qmf_directory (counsellor, team_lead, status) values
('Amandeep Kaur Oshan','Navdeep','Active'),
('Chandana Jaiswal','Gazala','Active'),
('Janhavi Singh','Gazala','Active'),
('Muskan Singhal','Navdeep','Active'),
('Nakul Gandhi','Krishna','Active'),
('Prateek Rai','Krishna','Active'),
('Priti Rai','Krishna','Active'),
('Tarun Kumar','Gazala','Active'),
('Aahna','Gazala','Active'),
('Ainie Islam','Gazala','Active'),
('Amit Kumar','Navdeep','Active'),
('Aprajita','Navdeep','Active'),
('Simran Mishra','Krishna','Active'),
('Vanshika Kapoor','Gazala','Active'),
('Aniket Singh Bhakuni','Navdeep','Active'),
('Drishti Majumdar','Krishna','Active'),
('Harsha Vardhini Pirupilli','Gazala','Active'),
('Kriti Thakur','Gazala','Active'),
('Neha Samad','Krishna','Active'),
('Prabhuti Bansal','Gazala','Active'),
('Prerna Kaushik','Gazala','Active'),
('Rishika','Krishna','Active'),
('Sandhya Sridhar','Navdeep','Active'),
('Aarushi Sharma','Gazala','Active'),
('Abhishek Patra','Navdeep','Active'),
('Ayushi Kumari','Krishna','Active'),
('Ira Ravindra Junnarkar','Navdeep','Active'),
('Ishaan Singh','Krishna','Active'),
('Jasmeet Kaur','Navdeep','Active'),
('Mayank Kumar','Gazala','Active'),
('Shiv Verma','Krishna','Active'),
('Yukta Dhamu','Navdeep','Active'),
('Sahil Singh','Navdeep','Active'),
('Ritvik Bhandari','Gazala','Active'),
('Sristi Sahai','Krishna','Active')
on conflict (counsellor) do nothing;

alter table public.qmf_audits enable row level security;

-- One shared team workspace: any signed-in user can read and add audit records.
drop policy if exists "Signed-in team can read audits" on public.qmf_audits;
drop policy if exists "Signed-in team can add audits" on public.qmf_audits;
create policy "Signed-in team can read audits"
  on public.qmf_audits for select to authenticated using (true);
create policy "Signed-in team can add audits"
  on public.qmf_audits for insert to authenticated with check (auth.uid() = created_by);

grant usage on schema public to authenticated;
grant select, insert on public.qmf_audits to authenticated;
grant usage, select on sequence public.qmf_audits_id_seq to authenticated;
notify pgrst, 'reload schema';
