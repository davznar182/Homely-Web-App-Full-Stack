-- 004_enable_rls_and_policies_clean.sql
-- Habilita RLS y crea políticas mínimas seguras para staging/production.
-- WARNING: revisar y probar en staging antes de aplicar en producción.

BEGIN;

-- Enable RLS on core tables
ALTER TABLE IF EXISTS public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.rewards ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.reward_redemptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.activities ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.task_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.badges ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.user_badges ENABLE ROW LEVEL SECURITY;
ALTER TABLE IF EXISTS public.home_config ENABLE ROW LEVEL SECURITY;

-- Policies
-- Rewards: public read access (listings) but no write by anon
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policy WHERE polname = 'rewards_public_select') THEN
    CREATE POLICY rewards_public_select ON public.rewards
      FOR SELECT USING (true);
  END IF;
END$$;

-- Users: only the owner can SELECT their row
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policy WHERE polname = 'users_select_self') THEN
    CREATE POLICY users_select_self ON public.users
      FOR SELECT USING (auth.uid() = id);
  END IF;
END$$;

-- Tasks: owner can read/insert/update their tasks
-- NOTE: this project uses `assigned_to` as the FK to `users` (not `user_id`)
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policy WHERE polname = 'tasks_select_owner') THEN
    CREATE POLICY tasks_select_owner ON public.tasks
      FOR SELECT USING (assigned_to = auth.uid());
  END IF;
END$$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policy WHERE polname = 'tasks_insert_owner') THEN
    CREATE POLICY tasks_insert_owner ON public.tasks
      FOR INSERT WITH CHECK (assigned_to = auth.uid());
  END IF;
END$$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policy WHERE polname = 'tasks_update_owner') THEN
    CREATE POLICY tasks_update_owner ON public.tasks
      FOR UPDATE USING (assigned_to = auth.uid()) WITH CHECK (assigned_to = auth.uid());
  END IF;
END$$;

-- Reward redemptions: owner-only
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policy WHERE polname = 'redemptions_select_owner') THEN
    CREATE POLICY redemptions_select_owner ON public.reward_redemptions
      FOR SELECT USING (user_id = auth.uid());
  END IF;
END$$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policy WHERE polname = 'redemptions_insert_owner') THEN
    CREATE POLICY redemptions_insert_owner ON public.reward_redemptions
      FOR INSERT WITH CHECK (user_id = auth.uid());
  END IF;
END$$;

-- Activities/notifications: owner can read
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policy WHERE polname = 'activities_select_owner') THEN
    CREATE POLICY activities_select_owner ON public.activities
      FOR SELECT USING (user_id = auth.uid());
  END IF;
END$$;

DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policy WHERE polname = 'notifications_select_owner') THEN
    CREATE POLICY notifications_select_owner ON public.notifications
      FOR SELECT USING (user_id = auth.uid());
  END IF;
END$$;

-- Task templates, badges and home_config: adjust to your access model.
-- Default: deny anonymous writes; allow SELECT for authenticated only
DO $$ BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_policy WHERE polname = 'generic_select_authenticated') THEN
    CREATE POLICY generic_select_authenticated ON public.task_templates
      FOR SELECT USING (auth.role() = 'authenticated');
  END IF;
END$$;

-- Restrict RPCs: revoke public execute, grant to authenticated role
REVOKE EXECUTE ON FUNCTION public.redeem_reward(uuid, uuid) FROM public;
GRANT EXECUTE ON FUNCTION public.redeem_reward(uuid, uuid) TO authenticated;

REVOKE EXECUTE ON FUNCTION public.complete_task(uuid, uuid) FROM public;
GRANT EXECUTE ON FUNCTION public.complete_task(uuid, uuid) TO authenticated;

COMMIT;

-- Rollback notes (to disable RLS and policies):
-- ALTER TABLE public.users DISABLE ROW LEVEL SECURITY;
-- DROP POLICY IF EXISTS rewards_public_select ON public.rewards;
