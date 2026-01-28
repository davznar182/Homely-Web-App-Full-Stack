**Deployment Notes — Final cutover checklist**

Purpose
- Final checklist and commands to complete the Supabase migration cutover from staging to production.

Pre-merge requirements
- All automated smoke tests must pass against staging (`node scripts/migrate/full-smoke.cjs`).
- RLS must be applied and verified in staging (`db/migrations/004_enable_rls_and_policies_clean.sql`).
- `SUPABASE_SERVICE_ROLE_KEY` must be rotated and stored in secrets.

Cutover checklist (production)
1. Schedule a short maintenance window and inform stakeholders.
2. Create a DB snapshot in Supabase Dashboard (backup) and download it if needed.
3. Ensure CI has the new `SUPABASE_SERVICE_ROLE_KEY` secret ready (but do not apply to production yet).
4. Merge PR to main (only after reviewers approve).
5. Deploy application with the new frontend build that uses `VITE_SUPABASE_URL` and ANON key.
6. Immediately update production secrets: replace `SUPABASE_SERVICE_ROLE_KEY` with the rotated key and deploy/restart server workers.
7. Run post-deploy smoke tests from a secure environment (CI or admin machine):

```powershell
$env:SUPABASE_URL="https://<prod>.supabase.co"
$env:SUPABASE_ANON_KEY="<PROD_ANON_KEY>"
$env:SUPABASE_SERVICE_ROLE_KEY="<PROD_SERVICE_ROLE_KEY>"
node scripts/migrate/verify-frontend-access.cjs
node scripts/migrate/full-smoke.cjs
```

8. Manual E2E in production (quick sanity checks):
- Sign in as a test user (or impersonate) and: create a task, complete a task, try redeeming a reward.
- Confirm notifications appear and that user-level pages only show the user's data.

Rollback plan
- If critical failures occur, restore DB from snapshot and rollback the deployed release.
- Commands (example):

```powershell
# Restore using pg_restore (example)
pg_restore -d "postgres://postgres:...@db.<project>.supabase.co:5432/postgres" path/to/backup.dump
```

Post-deploy monitoring (first 60 minutes)
- Watch error rate, auth failures, and RPC failures.
- If error spike > threshold (example: 5% failures for 5 minutes), roll back.

Notes
- Do NOT commit any secrets to the repository. Use your platform's secrets manager.
- Keep a record of who rotated the keys and when (audit).
