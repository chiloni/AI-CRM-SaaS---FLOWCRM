-- FLOWCRM — Supabase / PostgreSQL schema
-- Run this in the Supabase SQL editor (Database > SQL Editor > New query).
--
-- Model: one workspace per company. Row level security restricts every row
-- to members of that workspace, so the anon key can be used in the browser.

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------- core
create type member_role as enum ('owner', 'admin', 'manager', 'rep');
create type customer_status as enum ('lead', 'customer', 'churned');
create type deal_stage as enum ('new', 'contacted', 'qualified', 'proposal', 'negotiation', 'won', 'lost');
create type invoice_status as enum ('draft', 'sent', 'paid', 'overdue');
create type plan_id as enum ('starter', 'professional', 'business');

create table workspaces (
  id uuid primary key default gen_random_uuid(),
  name text not null default 'My workspace',
  currency text not null default 'USD',
  plan plan_id not null default 'professional',
  plan_seats int not null default 5,
  created_at timestamptz not null default now()
);

create table members (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  user_id uuid references auth.users(id) on delete set null,
  email text not null,
  name text not null,
  role member_role not null default 'rep',
  title text default 'Team member',
  color text default '#2f6bff',
  status text not null default 'invited' check (status in ('active', 'invited')),
  invited_at timestamptz default now(),
  joined_at timestamptz default now(),
  unique (workspace_id, email)
);

create table customers (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  name text not null,
  company text not null,
  email text,
  phone text,
  status customer_status not null default 'lead',
  segment text not null default 'SMB',
  owner_id uuid references members(id) on delete set null,
  lifetime_value numeric(12,2) not null default 0,
  website text,
  location text,
  tags text[] not null default '{}',
  last_contact_at timestamptz default now(),
  created_at timestamptz not null default now()
);

create table customer_notes (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references customers(id) on delete cascade,
  workspace_id uuid not null references workspaces(id) on delete cascade,
  author_id uuid references members(id) on delete set null,
  body text not null,
  created_at timestamptz not null default now()
);

create table customer_interactions (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references customers(id) on delete cascade,
  workspace_id uuid not null references workspaces(id) on delete cascade,
  type text not null check (type in ('call', 'email', 'meeting', 'note', 'task')),
  summary text not null,
  by_id uuid references members(id) on delete set null,
  at timestamptz not null default now()
);

create table customer_attachments (
  id uuid primary key default gen_random_uuid(),
  customer_id uuid not null references customers(id) on delete cascade,
  workspace_id uuid not null references workspaces(id) on delete cascade,
  name text not null,
  size int not null,
  mime_type text,
  storage_path text not null,
  created_at timestamptz not null default now()
);

create table deals (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  customer_id uuid not null references customers(id) on delete cascade,
  owner_id uuid references members(id) on delete set null,
  title text not null,
  value numeric(12,2) not null default 0,
  stage deal_stage not null default 'new',
  probability int not null default 20 check (probability between 0 and 100),
  deadline timestamptz,
  notes text default '',
  lost_reason text,
  created_at timestamptz not null default now()
);

create table deal_history (
  id uuid primary key default gen_random_uuid(),
  deal_id uuid not null references deals(id) on delete cascade,
  workspace_id uuid not null references workspaces(id) on delete cascade,
  from_stage deal_stage,
  to_stage deal_stage not null,
  by_id uuid references members(id) on delete set null,
  note text,
  at timestamptz not null default now()
);

create table invoices (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  customer_id uuid not null references customers(id) on delete cascade,
  number text not null,
  issue_date date not null default current_date,
  due_date date not null,
  status invoice_status not null default 'draft',
  tax_rate numeric(5,2) not null default 8,
  notes text default '',
  paid_at timestamptz,
  created_at timestamptz not null default now(),
  unique (workspace_id, number)
);

create table invoice_items (
  id uuid primary key default gen_random_uuid(),
  invoice_id uuid not null references invoices(id) on delete cascade,
  description text not null,
  qty numeric(10,2) not null default 1,
  rate numeric(12,2) not null default 0
);

create table expenses (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  vendor text not null,
  category text not null,
  amount numeric(12,2) not null,
  date date not null default current_date,
  note text default ''
);

create table appointments (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  customer_id uuid references customers(id) on delete cascade,
  owner_id uuid references members(id) on delete set null,
  title text not null,
  start timestamptz not null,
  duration_min int not null default 30,
  kind text not null default 'call',
  location text
);

create table automations (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  name text not null,
  trigger text not null,
  action text not null,
  enabled boolean not null default true,
  runs int not null default 0,
  last_run_at timestamptz,
  created_at timestamptz not null default now()
);

create table activities (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  actor_id uuid references members(id) on delete set null,
  kind text not null,
  message text not null,
  at timestamptz not null default now()
);

create table ai_usage (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references workspaces(id) on delete cascade,
  member_id uuid references members(id) on delete set null,
  task text not null,
  tokens int not null default 0,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------------- helpers
create or replace function is_workspace_member(ws uuid)
returns boolean language sql security definer stable as $$
  select exists (
    select 1 from members m
    where m.workspace_id = ws and m.user_id = auth.uid() and m.status = 'active'
  );
$$;

create or replace function my_role(ws uuid)
returns member_role language sql security definer stable as $$
  select role from members where workspace_id = ws and user_id = auth.uid() limit 1;
$$;

create or replace function deal_workspace(d uuid)
returns uuid language sql security definer stable as $$
  select workspace_id from deals where id = d;
$$;

-- ---------------------------------------------------------------- RLS
alter table workspaces enable row level security;
alter table members enable row level security;
alter table customers enable row level security;
alter table customer_notes enable row level security;
alter table customer_interactions enable row level security;
alter table customer_attachments enable row level security;
alter table deals enable row level security;
alter table deal_history enable row level security;
alter table invoices enable row level security;
alter table invoice_items enable row level security;
alter table expenses enable row level security;
alter table appointments enable row level security;
alter table automations enable row level security;
alter table activities enable row level security;
alter table ai_usage enable row level security;

create policy "read my workspace" on workspaces for select
  using (is_workspace_member(id));

create policy "members read" on members for select
  using (is_workspace_member(workspace_id));

create policy "admins manage members" on members for all
  using (is_workspace_member(workspace_id) and my_role(workspace_id) in ('owner', 'admin', 'manager'))
  with check (is_workspace_member(workspace_id) and my_role(workspace_id) in ('owner', 'admin', 'manager'));

-- Customers: everyone reads; reps and up write; only admins delete.
create policy "customers read" on customers for select using (is_workspace_member(workspace_id));
create policy "customers insert" on customers for insert with check (is_workspace_member(workspace_id));
create policy "customers update" on customers for update using (is_workspace_member(workspace_id));
create policy "customers delete" on customers for delete
  using (is_workspace_member(workspace_id) and my_role(workspace_id) in ('owner', 'admin'));

create policy "notes read" on customer_notes for select using (is_workspace_member(workspace_id));
create policy "notes write" on customer_notes for insert with check (is_workspace_member(workspace_id));
create policy "interactions read" on customer_interactions for select using (is_workspace_member(workspace_id));
create policy "interactions write" on customer_interactions for insert with check (is_workspace_member(workspace_id));
create policy "attachments read" on customer_attachments for select using (is_workspace_member(workspace_id));
create policy "attachments write" on customer_attachments for insert with check (is_workspace_member(workspace_id));

create policy "deals read" on deals for select using (is_workspace_member(workspace_id));
create policy "deals write" on deals for insert with check (is_workspace_member(workspace_id));
create policy "deals update" on deals for update using (is_workspace_member(workspace_id));
create policy "deals delete" on deals for delete
  using (is_workspace_member(workspace_id) and my_role(workspace_id) in ('owner', 'admin'));

create policy "deal history read" on deal_history for select using (is_workspace_member(workspace_id));
create policy "deal history write" on deal_history for insert with check (is_workspace_member(workspace_id));

create policy "invoices read" on invoices for select using (is_workspace_member(workspace_id));
create policy "invoices write" on invoices for all
  using (is_workspace_member(workspace_id) and my_role(workspace_id) in ('owner', 'admin', 'manager'))
  with check (is_workspace_member(workspace_id) and my_role(workspace_id) in ('owner', 'admin', 'manager'));
create policy "invoice items read" on invoice_items for select
  using (is_workspace_member((select workspace_id from invoices where id = invoice_id)));

create policy "expenses read" on expenses for select using (is_workspace_member(workspace_id));
create policy "expenses write" on expenses for all
  using (is_workspace_member(workspace_id) and my_role(workspace_id) in ('owner', 'admin', 'manager'))
  with check (is_workspace_member(workspace_id) and my_role(workspace_id) in ('owner', 'admin', 'manager'));

create policy "appointments read" on appointments for select using (is_workspace_member(workspace_id));
create policy "appointments write" on appointments for insert with check (is_workspace_member(workspace_id));

create policy "automations read" on automations for select using (is_workspace_member(workspace_id));
create policy "automations write" on automations for all
  using (is_workspace_member(workspace_id) and my_role(workspace_id) in ('owner', 'admin', 'manager'))
  with check (is_workspace_member(workspace_id) and my_role(workspace_id) in ('owner', 'admin', 'manager'));

create policy "activities read" on activities for select using (is_workspace_member(workspace_id));
create policy "activities write" on activities for insert with check (is_workspace_member(workspace_id));

create policy "ai usage read" on ai_usage for select using (is_workspace_member(workspace_id));
create policy "ai usage write" on ai_usage for insert with check (is_workspace_member(workspace_id));

-- ---------------------------------------------------------------- storage
insert into storage.buckets (id, name, public)
values ('customer-attachments', 'customer-attachments', false)
on conflict (id) do nothing;

create policy "members read attachments" on storage.objects for select
  using (bucket_id = 'customer-attachments' and auth.role() = 'authenticated');

create policy "members upload attachments" on storage.objects for insert
  with check (bucket_id = 'customer-attachments' and auth.role() = 'authenticated');

-- ---------------------------------------------------------------- signup hook
-- Creates a workspace + owner membership the first time a user signs up.
create or replace function handle_new_user()
returns trigger language plpgsql security definer as $$
declare ws uuid; new_member uuid;
begin
  insert into workspaces (name) values (coalesce(new.raw_user_meta_data->>'company', 'My workspace'))
  returning id into ws;

  insert into members (workspace_id, user_id, email, name, role, status, title)
  values (ws, new.id, new.email, coalesce(new.raw_user_meta_data->>'full_name', split_part(new.email, '@', 1)), 'owner', 'active', 'Owner')
  returning id into new_member;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function handle_new_user();

-- Optional demo seed: copy the rows from the app's demo workspace.
-- The app ships with the same data locally so it is useful without a database.
