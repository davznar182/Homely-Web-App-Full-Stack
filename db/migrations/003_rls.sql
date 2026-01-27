-- 003_rls.sql
-- Ejemplos de políticas RLS para tablas sensibles.
-- Activar RLS en Supabase SQL editor manualmente (SET ROLE anon won't bypass RLS).

-- Habilitar RLS en tablas (ejemplo)
alter table users enable row level security;
alter table tasks enable row level security;
alter table notifications enable row level security;
alter table reward_redemptions enable row level security;
alter table rewards enable row level security;

-- Política: permitir a un usuario ver y modificar solo su fila en `users`
create policy "users_own_profile" on users
  for all
  using (auth.uid() = id)
  with check (auth.uid() = id);

-- Política: tareas visibles si assigned_to = auth.uid() OR public read
create policy "tasks_assigned_or_public" on tasks
  for select
  using (assigned_to = auth.uid() or assigned_to is null);

create policy "tasks_owner_modify" on tasks
  for update, delete
  using (assigned_to = auth.uid())
  with check (assigned_to = auth.uid());

-- Notificaciones: solo el owner
create policy "notifications_owner" on notifications
  for all
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- Reward redemptions: solo el owner puede ver/insertar su canje
create policy "redemptions_owner" on reward_redemptions
  for all
  using (user_id = auth.uid())
  with check (user_id = auth.uid());

-- Recompensas (catalogo) pueden ser públicas para lectura, pero restringidas para insert/update a members
create policy "rewards_public_select" on rewards
  for select
  using (true);

create policy "rewards_admin_modify" on rewards
  for insert, update, delete
  using (auth.role() = 'supabase_admin')
  with check (auth.role() = 'supabase_admin');

-- Nota: `auth.uid()` y `auth.role()` requieren Supabase Auth y JWT.
-- Para migraciones (scripts de servicio) usar SERVICE_ROLE_KEY que ignora RLS.
