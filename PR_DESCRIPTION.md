PR Title: Migrate persistence to Supabase, add migrations, RLS and runbook

Summary
- Replace localStorage persistence with Supabase-backed storage. Add SQL migrations, RPCs for atomic operations, RLS policies and migration/runbook scripts.

Files changed (high level)
- `App.tsx`, `src/lib/supabase.ts` — frontend Supabase client and handlers
- `db/migrations/001_create_schema.sql`
- `db/migrations/002_rpcs.sql`
- `db/migrations/004_enable_rls_and_policies.sql`
- `scripts/migrate/*` — export, import and smoke tests
- `scripts/rls/ROTATE_SERVICE_ROLE_KEY.md`
- `DEPLOY_CHECKLIST.md`, `db/migrations/README.md`

Deployment notes
- Apply `001` and `002` to staging (already applied). Before enabling RLS, run smoke tests using `SERVICE_ROLE_KEY` and verify frontend uses only ANON/AUTH keys.
- To enable RLS, run `004_enable_rls_and_policies.sql` and then immediately rotate `service_role` key and update secrets.

Verification steps (must pass before merge)
1. Run `node scripts/migrate/verify-frontend-access.cjs` with ANON key — ensure public reads/denies match expectations.
2. Run `node scripts/migrate/full-smoke.cjs` with SERVICE_ROLE — RPCs and admin flows must pass.
3. Manual E2E: create, complete task; redeem reward; check notifications.

Rollback
- If critical issue appears, restore DB snapshot and revert the deployment. See `DEPLOY_CHECKLIST.md` for commands.

Checklist (for reviewers)
- [ ] Confirm schema and RPCs are correct for app data model
- [ ] Confirm scripts reproduce migration locally
- [ ] Approve enabling RLS and key rotation procedure
- [ ] Approve PR description and deploy checklist
Feature: Supabase migration and runtime integration

Summary:
- Migrate localStorage persistence to Supabase Postgres.
- Add SQL migrations: schema and RPCs.
- Add frontend Supabase client and update `App.tsx` to read/write to Supabase.
- Add migration scripts and smoke tests.

Files changed:
- db/migrations/*
- scripts/migrate/*
- src/lib/supabase.ts
- App.tsx

Runbook / verification:
1. In staging, ensure `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` set.
2. Run `node scripts/migrate/smoke-test.js` with `SUPABASE_SERVICE_ROLE_KEY` to validate RPCs.
3. Run `node scripts/migrate/full-smoke.js` to exercise CRUD + RPCs and cleanup.
4. Manually test UI flows in staging (create/complete task, redeem reward, notifications).

Migration notes:
- RLS policies are provided in `db/migrations/003_rls.sql` but NOT enabled by default; enable after QA.
- Rotate `SUPABASE_SERVICE_ROLE_KEY` after migration is finalized.
