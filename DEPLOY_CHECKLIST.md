**Deploy Checklist — Supabase migration & RLS enablement**

Prerequisites
- Recent DB backup (snapshot or `pg_dump`).
- Owner/Admin access to Supabase project and deployment secret stores.
- Local tools: `supabase` CLI (recommended) or `psql`, `node` and `npm` for smoke tests.

Quick steps
1. Backup database: `pg_dump` or Dashboard snapshot.
2. Apply RLS SQL: `db/migrations/004_enable_rls_and_policies.sql`.
3. Rotate `service_role` key (see `scripts/rls/ROTATE_SERVICE_ROLE_KEY.md`).
4. Update CI/servers with new key and redeploy.
5. Run smoke tests: `scripts/migrate/full-smoke.cjs` and `scripts/migrate/verify-frontend-access.cjs`.
6. E2E QA in staging (authenticated flows).
7. Merge PR and schedule production cutover.

Commands (examples)
```powershell
# using supabase CLI (must be logged in with access to the project)
supabase db query --file db/migrations/004_enable_rls_and_policies.sql

# or using psql with a DATABASE_URL (exported as env var)
$env:DATABASE_URL = "postgres://..."
psql $env:DATABASE_URL -f db/migrations/004_enable_rls_and_policies.sql

# run verification scripts
$env:SUPABASE_URL="https://<project>.supabase.co"
$env:SUPABASE_ANON_KEY="<ANON_KEY>"
$env:SUPABASE_SERVICE_ROLE_KEY="<SERVICE_ROLE_KEY>"
node scripts/migrate/verify-frontend-access.cjs
node scripts/migrate/full-smoke.cjs
```

Rollback
- If anything fails, restore DB from snapshot or run `psql` restore:
```powershell
pg_restore -d $env:DATABASE_URL path/to/backup.dump
```

Verification checklist
- [ ] `rewards` readable by ANON (if intended)
- [ ] `users` and sensitive tables denied for ANON
- [ ] RPCs (`redeem_reward`, `complete_task`) not executable by ANON
- [ ] Authenticated users can call RPCs as expected
- [ ] Smoke tests pass locally and in staging

Monitoring
- Watch logs and error rates for 30–60 minutes after cutover. Revert if critical failures.
Deployment checklist — Supabase migration

Before deploy to production:
- [ ] Backup production DB (export SQL/dump)
- [ ] Confirm migration scripts ran in staging and data verified
- [ ] Confirm E2E tests pass in staging
- [ ] Review `db/migrations/003_rls.sql` and schedule RLS enable window
- [ ] Prepare key rotation plan for `SUPABASE_SERVICE_ROLE_KEY`

Deployment steps:
1. Merge PR into main
2. Deploy frontend pointing to production `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`
3. Run migration scripts (if any remaining) with service role key
4. Verify critical flows in production (create/complete task, redeem reward)

Post-deploy:
- [ ] Rotate service role key and update secrets
- [ ] Monitor logs and errors for permission denied or unexpected failures
- [ ] Enable RLS only after verifying auth flows
