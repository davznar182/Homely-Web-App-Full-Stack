# Migración a Supabase — Guía completa

Esta guía explica paso a paso cómo conectar la aplicación Homely a Supabase, qué componentes deben tocarse, el esquema recomendado, ejemplos SQL, snippets de `@supabase/supabase-js`, y el plan de migración de datos.

---

## Resumen rápido
- Objetivo: sustituir la persistencia actual (localStorage / JSON) por Supabase (Postgres + Auth + Storage + Realtime).
- Archivos clave a modificar: `App.tsx` y componentes que usan datos (ver lista más abajo).
- Variables de entorno: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY` (añadir en `.env`).

- `notifications` → tabla `notifications`
- `customRoutines` / `task_templates` → tabla `task_templates`
- `homeConfig` → tabla `home_config` (opcional)
- `badges` + `user_badges` → tablas `badges` y relacional `user_badges`

Además hay datos temporales/ephemeral que podemos dejar en localStorage o mover según criterio:
- `processed_recurrent_tasks`, `sentNotificationIds` → pueden permanecer locales si no se necesita sincronización entre dispositivos.

Referencias en el repo: la mayoría de la lógica está en `App.tsx` (carga/guardado y handlers), y los componentes son: `TaskList.tsx`, `Members.tsx`, `Rewards.tsx`, `Notifications.tsx`, `Achievements.tsx`, `MyTasks.tsx`, `Profile.tsx`, `DashboardPro.tsx`, `Statistics.tsx`.
---
## Component Overview — descripción por componente (qué hace y qué datos necesita)

Nota: usar esta sección como referencia rápida antes de empezar a codificar cada componente.

- `App.tsx` (core): Estado global y coordinación. Carga inicial, sincronización con localStorage y handlers centrales (crear/editar/eliminar tareas y miembros, notificaciones, actividades, redenciones). Debe convertirse en el punto que orquesta las llamadas a Supabase y maneja la persistencia local temporal.

- `TaskList.tsx`: Vista principal de tareas (lista, filtros, sorting). Necesita `tasks` y `users` para mostrar asignados. Operaciones: crear tarea (invoca `addTask`), editar, eliminar, comentar.

- `MyTasks.tsx`: Filtrado de tareas por `currentUserId`. Debe usar query con `.eq('assigned_to', currentUserId)`.

- `Members.tsx`: Gestión de perfiles (crear/editar/eliminar miembros). Afecta `users` y debe mostrar puntos y badges.

- `Rewards.tsx`: Catálogo de recompensas y acción de canjear. Lee `rewards`, escribe en `reward_redemptions` y actualiza `users.points`.

- `Notifications.tsx` y `NotificationBell.tsx`: Listado de notificaciones; la campana puede subscribirse a realtime para cambios. Acciones: marcar leído (`update notifications read=true`) y crear notificaciones (`insert`).


- `Profile.tsx`: Editar perfil del usuario actual (`users` table). Opcionalmente `user_settings` para preferencias.

- `DashboardPro.tsx` y `Statistics.tsx`: Vistas analíticas que hacen SELECTs con agregaciones sobre `tasks`, `activities`, `users`.


---

## Flujos críticos — paso a paso (ejemplos concretos)

Usar estas secuencias cuando implementéis los handlers y/o RPCs.

1) Cambio de usuario (sesión simple, sin Auth)
  - `App.tsx` carga → `supabase.from('users').select('*')` → `setMembers(data)`.
  - El usuario elige perfil → `setCurrentUserId(id)` + `localStorage.setItem('homely_currentUserId', id)`.

2) Crear tarea (UI → DB → estado local)
  - Usuario rellena formulario en `TaskList` y envía.
  - Handler `addTask` ejecuta `insert` en `tasks` y espera respuesta.
  - Al recibir `data[0]`, actualizar estado local `setTasks(prev => [data[0], ...prev])` y opcionalmente emitir `addActivity` + `addNotification` (también escritos en DB).

3) Completar tarea (operación atómica recomendada)
  - Opción A (RPC/transacción): Llamar a RPC `complete_task(user_id, task_id)` que:
    - marca la tarea como `completed`, añade `completed_at`, actualiza puntos/experience en `users`, inserta `activities`, y devuelve el nuevo estado del usuario.
  - Opción B (frontend): `update tasks ...` y luego `update users ...` (no atómico → riesgo de inconsistencia si falla la segunda operación).

4) Canjear recompensa (recomendado RPC)
  - Frontend llama `supabase.rpc('redeem_reward', { p_user, p_reward })`.
  - El RPC valida puntos, inserta en `reward_redemptions`, actualiza `users.points`, y devuelve éxito o error.


## Implementación: buenas prácticas y decisiones importantes

- Optimistic UI vs esperar DB: Para operaciones rápidas (p. ej. marcar notificación leída), podéis hacer optimistic updates, pero revertir si la llamada falla.
- Sincronización estado local: siempre usar la respuesta de Supabase para poblar el estado React (evitar IDs generadas localmente a menos que se confirme la inserción).
- Errores y reintentos: retry/backoff para fallos de red, e informar al usuario con snackbar/toast.
- RLS y Auth: si activáis RLS, crear políticas que permitan lectura/escritura solo al owner (ej. `user_id = auth.uid()`), y adaptar queries para usar `supabase.auth.user()`.

---

## PR checklist sugerido para cada cambio

- Añadir tests manuales: pasos para QA en la PR description (crear tarea, completar, canjear recompensa).
- Añadir migración SQL (DDL o RPC) en una carpeta `db/migrations/` o documento en la PR.
- Incluir cambios en `.env.example` con las variables necesarias.
- Comentar en la PR si la implementación usa RPC y por qué.

---

## Ejemplos concretos adicionales

- SELECT tareas del usuario actual (paginado simple):

```ts
const { data, error } = await supabase
  .from('tasks')
  .select('*')
  .eq('assigned_to', currentUserId)
  .order('due_date', { ascending: true })
  .limit(50)
```

- Insertar comentario con attachments (assumiendo URLs ya subidas a Storage):

```ts
await supabase.from('task_comments').insert([{ task_id: taskId, user_id: currentUserId, message, attachments: JSON.stringify(urls) }])
```

---

Si quieres, hago ahora los cambios prácticos: crear `src/lib/supabase.ts` y aplicar 3 ejemplos en `App.tsx` (`loadMembers`, `addTask`, `claimReward`) para que el equipo pueda ver un PR real. ¿Procedo con eso? 

## 1.1) Mapeo por componente (entrada del compañero: verificación y corrección)

Tu compañero ya identificó un mapeo inicial. He aquí la versión corregida y completada, lista para que el equipo la use como checklist al implementar las consultas a Supabase.

- `App.tsx` → tablas: `users`, `tasks`, `notifications`, `rewards`, `reward_redemptions`, `activities`, `task_templates`, `home_config`.
  - Operaciones típicas: SELECT al iniciar, INSERT/UPDATE/DELETE segun acciones del usuario.

- `TaskList.tsx` → tabla principal `tasks`; consultas auxiliares a `task_types` (si se normaliza) y `users` para mostrar asignados. (CRUD de tareas desde UI)

- `Members.tsx` → tabla `users` (CRUD de usuarios; gestionar puntos, badges y metadata)

- `Rewards.tsx` → tabla `rewards` (catalogo) y `reward_redemptions` (historial). Operaciones: SELECT de catálogo, INSERT en `reward_redemptions`, UPDATE puntos en `users` (idealmente via RPC/transaction).

- `Notifications.tsx` → tabla `notifications` (SELECT para listar, UPDATE para marcar como leída). Opcional: suscripción Realtime para notificaciones.

- `Achievements.tsx` → `badges` y `user_badges` (leer badges globales y badges por usuario). `users` mantiene puntos/experience pero badges deben ser relacionales.

- `MyTasks.tsx` → `tasks` filtradas por `assigned_to` = `currentUserId` (SELECT con filtros y paginado opcional).

- `DashboardPro.tsx` → lectura agregada: `tasks`, `users`, `activities` (solo lectura; queries con agregaciones).

- `Statistics.tsx` → `tasks` y `activities` (queries con agregaciones y group by).

- `Profile.tsx` → `users` (SELECT, UPDATE perfil, preferencias si las portáis a DB: `user_settings`).

- `comentarios` (si se implementan) → `task_comments` (SELECT, INSERT, DELETE). Las `attachments` pueden almacenarse en Supabase Storage y guardarse como URLs en `task_comments.attachments`.

- Columnas FK normalizadas: `tasks.assigned_to` → `users.id`; `task_comments.task_id` → `tasks.id`; `notifications.user_id` → `users.id`; `reward_redemptions.user_id` → `users.id`.
- Para operaciones que afectan puntos y estados relacionados (p.ej. completar tarea, canjear recompensa), usar funciones RPC o transacciones en Postgres para garantizar atomicidad y evitar condiciones de carrera.
- `currentUserId` en `App.tsx`: recomendable migrar a Supabase Auth y mapear el `user.id` de Auth al `users.id` en la tabla; si mantenéis selección local, documentad que seguiréis guardando `homely_currentUserId` en localStorage pero todas las queries deben filtrar por ese id.

### Relaciones (Foreign Keys) — mapeo final

- `task_comments.task_id` → `tasks.id`
- `task_comments.user_id` → `users.id`
- `tasks.assigned_to` → `users.id`
- `tasks.type` → `task_types.id` (si se crea `task_types`)
- `reward_redemptions.reward_id` → `rewards.id`
- `reward_redemptions.user_id` → `users.id`
- `notifications.user_id` → `users.id`
- `user_badges.user_id` → `users.id` and `user_badges.badge_id` → `badges.id`

### Funciones / handlers a modificar en `App.tsx` (mapa a Supabase)

- `handleAddTask()` → `supabase.from('tasks').insert(...)` (actualizar estado local con respuesta)
- `handleUpdateTask()` → `supabase.from('tasks').update(...).eq('id', id)`
- `handleDeleteTask()` → `supabase.from('tasks').delete().eq('id', id)`
- `handleCompleteTask()` → RPC/transacción que: actualiza `tasks.status`, añade `completed_at`, incrementa puntos/experience en `users`, inserta `activities`, crea notificación (si procede).
- `handleAddMember()` → `supabase.from('users').insert(...)`
- `handleUpdateMember()` → `supabase.from('users').update(...).eq('id', id)`
- `handleDeleteMember()` → `supabase.from('users').delete().eq('id', id)` (y limpiar FK en `tasks` ó reasignar)
- `handleClaimReward()` → RPC `redeem_reward(user_id, reward_id)` que valida puntos, crea `reward_redemptions` y actualiza `users.points` atómicamente.
- `addNotification()` → `supabase.from('notifications').insert(...)` y actualizar estado local con valor devuelto.
- `markNotificationAsRead()` → `supabase.from('notifications').update({ read: true }).eq('id', id)`

Para cada handler, devolver el objeto creado/actualizado desde Supabase y sincronizar el estado React (`setTasks`, `setMembers`, `setNotifications`, etc.) solo después de confirmar que la operación en DB fue exitosa.

---

---

## 2) Esquema recomendado (DDL)

Ejecutar estas sentencias SQL en Supabase → SQL Editor para crear las tablas mínimas.

```sql
-- Usuarios
create table users (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  avatar text,
  points int default 0,
  monthly_points int default 0,
  last_month_reset date,
  experience int default 0,
  created_at timestamptz default now()
);

-- Badges y relación usuario-badge
create table badges (
  id text primary key,
  name text not null,
  description text,
  icon text,
  rarity text
);

create table user_badges (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references users(id) on delete cascade,
  badge_id text references badges(id) on delete cascade,
  awarded_at timestamptz default now()
);
-- Tareas
create table tasks (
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
);
create index on tasks(assigned_to);
create index on tasks(due_date);

-- Comentarios (TaskComments)
create table task_comments (
  id uuid primary key default gen_random_uuid(),
  task_id uuid references tasks(id) on delete cascade,
  user_id uuid references users(id) on delete set null,
  message text,
  attachments jsonb,
);

-- Recompensas y canjeos
create table rewards (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  description text,
  points_cost int not null,
  icon text,
  created_at timestamptz default now()
);

create table reward_redemptions (
  id uuid primary key default gen_random_uuid(),
  reward_id uuid references rewards(id) on delete set null,
  points_spent int not null,
  redeemed_at timestamptz default now(),
  status text default 'pending'

create table notifications (
  user_id uuid references users(id) on delete cascade,
  type text,
  message text,
  data jsonb,
  read boolean default false,
  created_at timestamptz default now()
);

-- Actividades (activity log)
create table activities (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references users(id) on delete set null,
  type text,
  message text,
  data jsonb,
  timestamp timestamptz default now()
);

-- Task templates / custom routines
create table task_templates (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  description text,
  metadata jsonb,
  created_at timestamptz default now()
);

-- Home config (opcional)
create table home_config (
  id uuid primary key default gen_random_uuid(),
  name text,
  welcome_message text,
  created_at timestamptz default now()
);

```

Notas:
- Usé `uuid` para claves primarias y `gen_random_uuid()` (extensión pgcrypto o `pgcrypto`/`pgcrypto` alternativa). En Supabase la función por defecto suele ser `gen_random_uuid()`.
- Ajusta `on delete` según reglas de negocio.

---

## 3) Preparar proyecto Supabase y variables de entorno

1. Crear un nuevo proyecto en https://app.supabase.com.
2. En Settings → API copiar `Project URL` y `anon` `Public` key.
3. Añadir en `.env` (root del repo):

```env
VITE_SUPABASE_URL=https://xyzcompany.supabase.co
VITE_SUPABASE_ANON_KEY=eyJhbGciOiJI...
```

4. Añadir `.env` a `.gitignore` si no está.

---

## 4) Añadir cliente Supabase al frontend

Instalar en el proyecto:

```bash
npm install @supabase/supabase-js
```

Crear `src/lib/supabase.ts`:

```ts
import { createClient } from '@supabase/supabase-js'

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string

export const supabase = createClient(supabaseUrl, supabaseAnonKey)

export default supabase
```

Recomendación: si se usa Auth, implementar flujo de inicio de sesión con `supabase.auth` y utilizar RLS.

---

## 5) Snippets de uso (ejemplos para los handlers en `App.tsx`)

- Insertar tarea (`handleAddTask`):

```ts
const { data, error } = await supabase
  .from('tasks')
  .insert([{ title, description, assigned_to: assignedTo, due_date: dueDate, points, recurrence }])

if (error) throw error
// actualizar estado local con data[0]
```

- Actualizar tarea (`handleUpdateTask`):

```ts
await supabase.from('tasks').update({...updates}).eq('id', id)
```

- Eliminar tarea:

```ts
await supabase.from('tasks').delete().eq('id', id)
```

- Marcar completada + actualizar puntos (hacer transacción RPC):

Ejemplo simple en JS (no-transactional):

```ts
await supabase.from('tasks').update({ status: 'completed', completed_at: new Date().toISOString() }).eq('id', taskId)
await supabase.from('users').update({ points: newPoints }).eq('id', userId)
```

Mejor: crear una función server-side (Postgres function / RPC) que haga la operación atómica y devuelva resultado.

- Canjear recompensa (ejemplo RPC):

SQL (RPC básica):

```sql
create function redeem_reward(p_user uuid, p_reward uuid)
returns table(success boolean, message text) as $$
  declare
    cost int;
  begin
    select points_cost into cost from rewards where id = p_reward;
    if cost is null then
      return query select false, 'Reward not found';
    end if;
    if (select points from users where id = p_user) < cost then
      return query select false, 'Insufficient points';
    end if;
    update users set points = points - cost where id = p_user;
    insert into reward_redemptions (reward_id, user_id, points_spent, status) values (p_reward, p_user, cost, 'pending');
    return query select true, 'Redeemed';
  end;
$$ language plpgsql;
```

Y en frontend:

```ts
const { data, error } = await supabase.rpc('redeem_reward', { p_user: userId, p_reward: rewardId })
```

---

## 6) Migración de datos (desde localStorage a Supabase)

Opciones:

1. **Manual / UI**: Exportar JSON desde la app (DevTools → Application → localStorage → copiar claves `homely_*`) y en Supabase → Table Editor → Import CSV/JSON.
2. **Script**: Crear un pequeño script Node.js que lea archivos JSON (si los exportáis a `data/*.json`) y haga inserts con `@supabase/supabase-js`.

Ejemplo rápido de script de migración (Node):

```js
// scripts/migrate.js
import fs from 'fs'
import { createClient } from '@supabase/supabase-js'

const supabase = createClient(process.env.SUPABASE_URL, process.env.SUPABASE_SERVICE_ROLE_KEY)

const members = JSON.parse(fs.readFileSync('./data/homely_members.json'))
await supabase.from('users').insert(members.map(m => ({ id: m.id, name: m.name, points: m.points, avatar: m.avatar })))
// repetir para tasks, rewards, etc.
```

Nota: para migrar datos de producción usar `service_role` key y cuidado con permisos.

---

## 7) Realtime, Storage y Auth

- **Auth**: Usar `supabase.auth` para manejar usuarios reales. Si preferís mantener selección de perfil local, documentad la decisión y restringid RLS.
- **Realtime**: Suscribirse a canales de tabla (`supabase.channel`) para recibir notificaciones y actualizar UI en tiempo real (opcional pero recomendado).
- **Storage**: Usar Supabase Storage para `attachments` (imágenes) y guardar la URL en `task_comments.attachments`.

---

## 8) Recomendaciones de seguridad y RLS

- Si utilizáis Auth, activar Row Level Security y crear políticas para que un usuario sólo lea/escriba sus filas (ej. `notifications`, `tasks` asignadas, `reward_redemptions` propias).
- No exponer `service_role` en frontend; usar RPCs para lógica sensible.

---

## 9) Tareas concretas para el equipo (checklist entregable)

1. Crear proyecto Supabase y compartir `VITE_SUPABASE_URL` y `VITE_SUPABASE_ANON_KEY` (o añadirlas a secretos CI).
2. Crear tablas con el DDL propuesto y ajustar según necesidad.
3. Decidir flujo de autenticación (Supabase Auth o selección local de perfil).
4. Implementar `src/lib/supabase.ts` y añadir dependencia `@supabase/supabase-js`.
5. Implementar y probar handlers principales en `App.tsx`:
   - `addTask`, `updateTask`, `deleteTask`, `completeTask` (preferiblemente RPC para atómico)
   - `addMember`, `updateMember`, `deleteMember`
   - `addNotification`, `markNotificationAsRead`
   - `claimReward` → llamada RPC `redeem_reward`
6. Migrar datos: exportar JSON / ejecutar script de migración.
7. Ajustar componentes para usar queries (y mostrar spinner durante carga).
8. Añadir tests manuales / e2e para cubrir los flujos críticos.

---

## 10) Ejemplo minimal de PR de cambio (qué añadir en `App.tsx`)

1. Importar cliente:

```ts
import { supabase } from './lib/supabase'
```

2. Reemplazar carga inicial de `members` por:

```ts
const loadMembers = async () => {
  const { data, error } = await supabase.from('users').select('*')
  if (error) { console.error(error); return }
  setMembers(data || [])
}
useEffect(() => { loadMembers(); }, [])
```

3. Ejemplo `addNotification` que escribe en DB:

```ts
const addNotification = async (type, message, options) => {
  const { data, error } = await supabase.from('notifications').insert([{ user_id: options?.memberId || null, type, message, data: options }])
  if (!error) setNotifications(prev => [data[0], ...prev])
}
```

---

## 11) Consejos finales y prioridades

- Prioridad 1: `users`, `tasks`, `notifications`, `reward_redemptions` (flujos críticos).
- Prioridad 2: `activities`, `task_comments`, `rewards`, `task_templates`.
- Mantener `theme` y campos muy locales en localStorage si no necesitáis sincronización.
- Hacer pruebas con pocos datos antes de migrar todo el JSON.

---

Si quieres, implemento ahora el archivo `src/lib/supabase.ts` y preparo 3 PR-ready snippets (cambio en `App.tsx` para `loadMembers`, ejemplo `addTask`, ejemplo `claimReward`). Dime si prefieres que lo haga y cuál de los 3 handlers quieres primero.
