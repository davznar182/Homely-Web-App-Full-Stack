# Migrations README

This folder contains SQL migrations and guidance to apply them to a Supabase project.

Steps (staging first):

1. Backup current DB
   - Use Supabase Project -> Backups or `pg_dump` from a trusted machine.

2. Create a staging project or use an isolated schema in your existing project.

3. Apply schema migration
   - Open Supabase SQL Editor and run `001_create_schema.sql`.
   - Verify tables created: `users`, `tasks`, `rewards`, `reward_redemptions`, `notifications`, `activities`, `task_templates`, `badges`, `user_badges`, `home_config`.

4. Apply RPCs
   - Run `002_rpcs.sql` in SQL Editor.
   - Verify functions `redeem_reward` and `complete_task` are present in Functions.

5. (Optional) Enable RLS and policies
   - Review `003_rls.sql` and adapt policies to your auth model. Apply in SQL Editor.

6. Run migration script (data migration)
   - Export current browser localStorage keys to JSON files under `data/` using DevTools.
   - Set environment variables (use service role key for migration):

```powershell
$env:SUPABASE_URL='https://your-project.supabase.co'
$env:SUPABASE_SERVICE_ROLE_KEY='your-service-role-key'
node scripts/migrate/all-migrate.js
```

7. Run smoke tests

```powershell
node scripts/migrate/smoke-test.js
```

8. Verify in UI
   - Start frontend against staging backend (set VITE_SUPABASE_URL and VITE_SUPABASE_ANON_KEY).
   - Test critical flows: create task, complete task, redeem reward, notifications, comments.

9. Production rollout
   - Repeat steps in production: backup, apply SQL, run migration script, enable RLS, rotate keys.

Rollback guidance
- If migration fails before enabling RLS:
  - Restore from backup (Supabase backups or pg_restore from saved dump).
- If migration succeeded but you need to revert schema changes:
  - Use your DB backup to restore or run DROP statements carefully.

Security notes
- Never commit `SERVICE_ROLE_KEY` to git.
- Use RLS policies and Supabase Auth for per-user access.

Contact
- If you need help applying this in your Supabase project, ask the team or provide the staging project details.
