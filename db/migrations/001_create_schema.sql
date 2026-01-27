-- 001_create_schema.sql
-- Esquema inicial para Supabase / Postgres

-- Enable pgcrypto extension if needed
create extension if not exists pgcrypto;

-- Usuarios
create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  avatar text,
  points int default 0,
  monthly_points int default 0,
  last_month_reset date,
  level int default 1,
  experience int default 0,
  created_at timestamptz default now()
);

-- Badges y relación usuario-badge
create table if not exists badges (
  id text primary key,
  name text not null,
  description text,
  icon text,
  rarity text
);

create table if not exists user_badges (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references users(id) on delete cascade,
  badge_id text references badges(id) on delete cascade,
  awarded_at timestamptz default now()
);

-- Tareas
create table if not exists tasks (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  assigned_to uuid references users(id),
  due_date date,
  status text,
  points int default 0,
  category text,
  created_at timestamptz default now(),
  urgency text,
  type text,
  recurrence text,
  next_recurrence_date date,
  completed_at timestamptz
);

create index if not exists idx_tasks_assigned_to on tasks(assigned_to);
create index if not exists idx_tasks_due_date on tasks(due_date);

-- Comentarios (TaskComments)
create table if not exists task_comments (
  id uuid primary key default gen_random_uuid(),
  task_id uuid references tasks(id) on delete cascade,
  user_id uuid references users(id) on delete set null,
  message text,
  attachments jsonb,
  created_at timestamptz default now()
);

-- Recompensas y canjeos
create table if not exists rewards (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  points_cost int not null,
  icon text,
  created_at timestamptz default now()
);

create table if not exists reward_redemptions (
  id uuid primary key default gen_random_uuid(),
  reward_id uuid references rewards(id) on delete set null,
  user_id uuid references users(id) on delete cascade,
  points_spent int not null,
  redeemed_at timestamptz default now(),
  status text default 'pending'
);

-- Notificaciones
create table if not exists notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references users(id) on delete cascade,
  type text,
  message text,
  data jsonb,
  read boolean default false,
  created_at timestamptz default now()
);

-- Actividades (activity log)
create table if not exists activities (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references users(id) on delete set null,
  type text,
  message text,
  data jsonb,
  timestamp timestamptz default now()
);

-- Task templates / custom routines
create table if not exists task_templates (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  metadata jsonb,
  created_at timestamptz default now()
);

-- Home config (opcional)
create table if not exists home_config (
  id uuid primary key default gen_random_uuid(),
  name text,
  welcome_message text,
  created_at timestamptz default now()
);

-- Índices adicionales según uso
create index if not exists idx_activities_user on activities(user_id);
create index if not exists idx_notifications_user on notifications(user_id);
