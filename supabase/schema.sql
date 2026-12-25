-- ENERGIA — schéma Supabase / PostgreSQL
-- Chaque table correspond à un champ du type `Dataset` (src/types/index.ts).
-- Remplacer MockRepository par SupabaseRepository (src/data/repository.ts) une fois les tables alimentées.

create table regions (
  id text primary key,                 -- centre, littorale, nord, sud, est
  name text not null,
  network_km numeric not null,
  substations int not null,
  substations_available int not null,
  households int not null,
  served_households int not null
);

create table plants (
  id text primary key,
  name text not null,
  tech text not null check (tech in ('Hydro','Gaz','Fioul','Solaire','Biomasse')),
  region_id text references regions(id),
  capacity_mw numeric not null,
  efficiency numeric not null,
  commissioned int
);

create table equipment (
  id text primary key,
  name text not null,
  site text not null,
  region_id text references regions(id),
  domain text not null check (domain in ('Production','Transport','Distribution')),
  kind text,
  criticality text check (criticality in ('Critique','Élevée','Moyenne')),
  plant_id text references plants(id)
);

create table plant_months (
  plant_id text references plants(id),
  month char(7) not null,               -- YYYY-MM
  energy_gwh numeric not null,
  target_gwh numeric not null,
  availability numeric not null,
  primary key (plant_id, month)
);

create table plant_daily (
  plant_id text references plants(id),
  day date not null,
  energy_mwh numeric not null,
  primary key (plant_id, day)
);

create table region_months (
  region_id text references regions(id),
  month char(7) not null,
  injected_gwh numeric, transported_gwh numeric, distributed_gwh numeric,
  loss_rate numeric, network_availability numeric, hse_compliance numeric, hours_worked numeric,
  primary key (region_id, month)
);

create table availability_daily (
  region_id text references regions(id),
  day date not null,
  availability numeric not null,
  primary key (region_id, day)
);

create table commercial_months (
  region_id text references regions(id),
  segment text not null,
  month char(7) not null,
  energy_gwh numeric, billed_m numeric, collected_m numeric, services_m numeric,
  primary key (region_id, segment, month)
);

create table clients (
  id bigint primary key,
  region_id text references regions(id),
  segment text not null,
  join_month char(7),
  consumption_mwh numeric
);

create table key_accounts (
  id text primary key, name text, sector text, segment text, region_id text references regions(id),
  consumption_gwh numeric, revenue_m numeric, payment_status text
);

create table network_incidents (
  id text primary key, date date, domain text, region_id text references regions(id),
  equipment_id text references equipment(id), type text, duration_min int, impact_mw numeric, status text
);

create table customer_incidents (
  id text primary key, date date, region_id text references regions(id), location text, cause text,
  clients_affected int, duration_h numeric, status text
);

create table interventions (
  id text primary key, date date, equipment_id text references equipment(id),
  type text check (type in ('Préventive','Corrective')), duration_h numeric, status text
);

create table hse_events (
  id text primary key, date date, site text, region_id text references regions(id), type text,
  severity text, lost_days int, description text, action text, owner text, status text
);

-- Lecture seule pour les utilisateurs authentifiés
alter table plant_months enable row level security;
create policy "read" on plant_months for select to authenticated using (true);
-- (répéter pour chaque table)
