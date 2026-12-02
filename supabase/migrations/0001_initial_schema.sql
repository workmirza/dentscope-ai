-- DentScope initial multi-practice schema (Supabase Postgres)
-- Apply only to a dedicated Supabase project after executing a BAA where required.
-- This schema is a starting point, not a HIPAA compliance certification.

create extension if not exists pgcrypto;

create table if not exists public.organizations (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 120),
  created_at timestamptz not null default now()
);

create table if not exists public.organization_memberships (
  organization_id uuid not null references public.organizations(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null check (role in ('owner','admin','dentist','hygienist','staff','read_only')),
  created_at timestamptz not null default now(),
  primary key (organization_id,user_id)
);
create index if not exists organization_memberships_user_idx on public.organization_memberships(user_id);

create table if not exists public.patients (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  chart_number text,
  first_name text not null,
  last_name text not null,
  date_of_birth date,
  created_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (organization_id,chart_number)
);
create index if not exists patients_org_name_idx on public.patients(organization_id,last_name,first_name);

create table if not exists public.encounters (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  patient_id uuid not null references public.patients(id) on delete restrict,
  provider_id uuid not null references auth.users(id),
  encounter_type text not null default 'comprehensive',
  status text not null default 'in_progress' check (status in ('scheduled','in_progress','ready_for_review','signed','closed')),
  started_at timestamptz not null default now(),
  ended_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists encounters_org_time_idx on public.encounters(organization_id,started_at desc);
create index if not exists encounters_patient_idx on public.encounters(patient_id,started_at desc);

create table if not exists public.imaging_studies (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  encounter_id uuid not null references public.encounters(id) on delete cascade,
  storage_bucket text not null default 'clinical-images',
  storage_path text not null,
  original_filename text not null,
  mime_type text not null,
  byte_size bigint not null check (byte_size > 0 and byte_size <= 52428800),
  sha256 text,
  modality text,
  acquired_at timestamptz,
  metadata jsonb not null default '{}'::jsonb,
  uploaded_by uuid not null references auth.users(id),
  created_at timestamptz not null default now(),
  unique (storage_bucket,storage_path)
);
create index if not exists imaging_studies_encounter_idx on public.imaging_studies(encounter_id,created_at);

create table if not exists public.image_annotations (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  imaging_study_id uuid not null references public.imaging_studies(id) on delete cascade,
  source text not null check (source in ('clinician','model')),
  label text not null,
  tooth_universal text,
  tooth_surface text,
  geometry jsonb not null,
  confidence numeric(6,5) check (confidence between 0 and 1),
  model_name text,
  model_version text,
  review_status text not null default 'unreviewed' check (review_status in ('unreviewed','accepted','rejected','edited')),
  reviewed_by uuid references auth.users(id),
  reviewed_at timestamptz,
  created_by uuid references auth.users(id),
  created_at timestamptz not null default now()
);
create index if not exists annotations_study_idx on public.image_annotations(imaging_study_id,created_at);

create table if not exists public.clinical_notes (
  id uuid primary key default gen_random_uuid(),
  organization_id uuid not null references public.organizations(id) on delete cascade,
  encounter_id uuid not null references public.encounters(id) on delete cascade,
  note_type text not null default 'clinical',
  content text not null default '',
  status text not null default 'draft' check (status in ('draft','pending_review','signed','amended')),
  author_id uuid not null references auth.users(id),
  signed_by uuid references auth.users(id),
  signed_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists clinical_notes_encounter_idx on public.clinical_notes(encounter_id,created_at);

create table if not exists public.audit_events (
  id bigint generated always as identity primary key,
  organization_id uuid not null references public.organizations(id) on delete cascade,
  actor_id uuid references auth.users(id),
  action text not null,
  resource_type text not null,
  resource_id text,
  request_id text,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index if not exists audit_events_org_time_idx on public.audit_events(organization_id,created_at desc);

create or replace function public.is_org_member(target_org uuid)
returns boolean language sql stable security definer set search_path=public
as $$ select exists(select 1 from public.organization_memberships m where m.organization_id=target_org and m.user_id=auth.uid()) $$;

create or replace function public.has_org_role(target_org uuid, allowed text[])
returns boolean language sql stable security definer set search_path=public
as $$ select exists(select 1 from public.organization_memberships m where m.organization_id=target_org and m.user_id=auth.uid() and m.role=any(allowed)) $$;

create or replace function public.create_practice_workspace(workspace_name text)
returns uuid language plpgsql security definer set search_path=public
as $$
declare new_org uuid;
begin
  if auth.uid() is null then raise exception 'Authentication required'; end if;
  if char_length(trim(workspace_name)) not between 2 and 120 then raise exception 'Workspace name must be 2–120 characters'; end if;
  insert into public.organizations(name) values(trim(workspace_name)) returning id into new_org;
  insert into public.organization_memberships(organization_id,user_id,role) values(new_org,auth.uid(),'owner');
  return new_org;
end $$;
revoke all on function public.create_practice_workspace(text) from public;
grant execute on function public.create_practice_workspace(text) to authenticated;

create or replace function public.touch_updated_at()
returns trigger language plpgsql as $$ begin new.updated_at=now(); return new; end $$;
drop trigger if exists patients_touch_updated_at on public.patients;
create trigger patients_touch_updated_at before update on public.patients for each row execute function public.touch_updated_at();
drop trigger if exists encounters_touch_updated_at on public.encounters;
create trigger encounters_touch_updated_at before update on public.encounters for each row execute function public.touch_updated_at();
drop trigger if exists clinical_notes_touch_updated_at on public.clinical_notes;
create trigger clinical_notes_touch_updated_at before update on public.clinical_notes for each row execute function public.touch_updated_at();

alter table public.organizations enable row level security;
alter table public.organization_memberships enable row level security;
alter table public.patients enable row level security;
alter table public.encounters enable row level security;
alter table public.imaging_studies enable row level security;
alter table public.image_annotations enable row level security;
alter table public.clinical_notes enable row level security;
alter table public.audit_events enable row level security;

drop policy if exists org_read_member on public.organizations;
create policy org_read_member on public.organizations for select to authenticated using (public.is_org_member(id));
drop policy if exists membership_read_self on public.organization_memberships;
create policy membership_read_self on public.organization_memberships for select to authenticated using (user_id=auth.uid() or public.has_org_role(organization_id,array['owner','admin']));

drop policy if exists patients_select_member on public.patients;
create policy patients_select_member on public.patients for select to authenticated using (public.is_org_member(organization_id));
drop policy if exists patients_insert_clinical on public.patients;
create policy patients_insert_clinical on public.patients for insert to authenticated with check (public.has_org_role(organization_id,array['owner','admin','dentist','hygienist','staff']) and created_by=auth.uid());
drop policy if exists patients_update_clinical on public.patients;
create policy patients_update_clinical on public.patients for update to authenticated using (public.has_org_role(organization_id,array['owner','admin','dentist','hygienist','staff'])) with check (public.is_org_member(organization_id));

drop policy if exists encounters_select_member on public.encounters;
create policy encounters_select_member on public.encounters for select to authenticated using (public.is_org_member(organization_id));
drop policy if exists encounters_insert_clinical on public.encounters;
create policy encounters_insert_clinical on public.encounters for insert to authenticated with check (public.has_org_role(organization_id,array['owner','admin','dentist','hygienist','staff']) and provider_id=auth.uid());
drop policy if exists encounters_update_clinical on public.encounters;
create policy encounters_update_clinical on public.encounters for update to authenticated using (public.has_org_role(organization_id,array['owner','admin','dentist','hygienist'])) with check (public.is_org_member(organization_id));

drop policy if exists imaging_select_member on public.imaging_studies;
create policy imaging_select_member on public.imaging_studies for select to authenticated using (public.is_org_member(organization_id));
drop policy if exists imaging_insert_clinical on public.imaging_studies;
create policy imaging_insert_clinical on public.imaging_studies for insert to authenticated with check (public.has_org_role(organization_id,array['owner','admin','dentist','hygienist','staff']) and uploaded_by=auth.uid());

drop policy if exists annotations_select_member on public.image_annotations;
create policy annotations_select_member on public.image_annotations for select to authenticated using (public.is_org_member(organization_id));
drop policy if exists annotations_insert_member on public.image_annotations;
create policy annotations_insert_member on public.image_annotations for insert to authenticated with check (public.has_org_role(organization_id,array['owner','admin','dentist','hygienist']) and (created_by is null or created_by=auth.uid()));
drop policy if exists annotations_update_member on public.image_annotations;
create policy annotations_update_member on public.image_annotations for update to authenticated using (public.has_org_role(organization_id,array['owner','admin','dentist','hygienist'])) with check (public.is_org_member(organization_id));

drop policy if exists notes_select_member on public.clinical_notes;
create policy notes_select_member on public.clinical_notes for select to authenticated using (public.is_org_member(organization_id));
drop policy if exists notes_insert_author on public.clinical_notes;
create policy notes_insert_author on public.clinical_notes for insert to authenticated with check (public.has_org_role(organization_id,array['owner','admin','dentist','hygienist']) and author_id=auth.uid());
drop policy if exists notes_update_author on public.clinical_notes;
create policy notes_update_author on public.clinical_notes for update to authenticated using (public.has_org_role(organization_id,array['owner','admin','dentist','hygienist']) and (status<>'signed' or signed_by=auth.uid())) with check (public.is_org_member(organization_id));

drop policy if exists audit_select_admin on public.audit_events;
create policy audit_select_admin on public.audit_events for select to authenticated using (public.has_org_role(organization_id,array['owner','admin']));
drop policy if exists audit_insert_member on public.audit_events;
create policy audit_insert_member on public.audit_events for insert to authenticated with check (public.is_org_member(organization_id) and (actor_id is null or actor_id=auth.uid()));

-- Enforce tenant-consistent foreign keys: a record in one practice cannot point
-- to a patient, encounter, or image belonging to another practice.
alter table public.patients add constraint patients_org_id_id_unique unique (organization_id,id);
alter table public.encounters add constraint encounters_org_id_id_unique unique (organization_id,id);
alter table public.imaging_studies add constraint imaging_org_id_id_unique unique (organization_id,id);
alter table public.encounters add constraint encounters_patient_same_org_fk
  foreign key (organization_id,patient_id) references public.patients(organization_id,id);
alter table public.imaging_studies add constraint imaging_encounter_same_org_fk
  foreign key (organization_id,encounter_id) references public.encounters(organization_id,id);
alter table public.image_annotations add constraint annotations_study_same_org_fk
  foreign key (organization_id,imaging_study_id) references public.imaging_studies(organization_id,id);
alter table public.clinical_notes add constraint notes_encounter_same_org_fk
  foreign key (organization_id,encounter_id) references public.encounters(organization_id,id);

-- Signed notes are immutable in this first schema. Corrections should be added
-- as a new amendment record after the amendment workflow is implemented.
drop policy if exists notes_update_author on public.clinical_notes;
create policy notes_update_author on public.clinical_notes for update to authenticated
  using (public.has_org_role(organization_id,array['owner','admin','dentist','hygienist']) and status <> 'signed')
  with check (public.is_org_member(organization_id) and status <> 'signed' and signed_by is null);
drop policy if exists notes_insert_author on public.clinical_notes;
create policy notes_insert_author on public.clinical_notes for insert to authenticated
  with check (public.has_org_role(organization_id,array['owner','admin','dentist','hygienist'])
    and author_id=auth.uid() and status='draft' and signed_by is null and signed_at is null);
