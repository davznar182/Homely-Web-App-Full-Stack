Rotate SUPABASE_SERVICE_ROLE_KEY - safe checklist

Summary
- This guide walks through rotating the Supabase `service_role` key with minimal risk.

Prerequisites
- You have a recent DB backup (snapshot or `pg_dump`).
- You have access to the Supabase project Owner or Admin account.
- You have access to update all server-side secrets (CI, hosting, server envs).

High-level steps
1. Prepare: ensure backups and list all places that use the `service_role` key (CI, server envs, scripts, automation).
2. Minimize client exposure: verify no client-side code uses the `service_role` key. Replace any occurrences with either anonymous or authenticated flows.
3. Schedule a short maintenance window (recommended) to update secrets quickly.
4. Rotate the key in the Supabase Dashboard and immediately update your services with the new key.
5. Verify service behavior and run smoke tests. Roll back if necessary using backups and logs.

Detailed steps
1) Inventory where the key is used
- Search your repo and deployment platform for `SUPABASE_SERVICE_ROLE_KEY` references. Example (in repo root):
  ```powershell
  git grep -n "SERVICE_ROLE_KEY" || true
  ```

2) Backup (if not already done)
- Dashboard snapshot or `pg_dump` (see MIGRATION_COMPLETE.md).

3) Prepare replacement secrets in your deployment systems
- For each host (Vercel, Netlify, Azure, GitHub Actions, Docker envs, etc.) open the secrets/variables panel and create a placeholder for the new key (or be ready to replace the old key immediately).

4) Rotate the key in Supabase
- In Supabase Dashboard: Project → Settings → API → Service Key → Rotate. The UI will show the new key once rotation completes. Copy it immediately.

5) Immediately update deployments & CI
- Paste the new key into all server-side secrets and redeploy or restart the services that depend on it. Example local test (PowerShell):
  ```powershell
  $env:SUPABASE_URL = "https://<project>.supabase.co"
  $env:SUPABASE_SERVICE_ROLE_KEY = "<NEW_SERVICE_ROLE_KEY>"
  node scripts/migrate/smoke-test.js
  ```

6) Verify functionality
- Run the automated smoke tests that exercise admin flows (migration scripts, RPC tests). Example:
  ```powershell
  # run smoke tests that require service role
  $env:SUPABASE_URL="https://<project>.supabase.co"
  $env:SUPABASE_SERVICE_ROLE_KEY="<NEW_SERVICE_ROLE_KEY>"
  node scripts/migrate/full-smoke.cjs
  ```
- Verify the frontend still works with ANON/Authenticated keys (no client-side use of service key).

7) Confirm logs and monitoring
- Check error logs, function invocations and failed auth attempts immediately after rotation.

8) Cleanup and documentation
- Remove any temporary placeholders. Update `README` and deployment docs with the date of rotation and who performed it.

Troubleshooting
- If services fail after rotation: restore previous state from backup and open the Dashboard → Project Settings → API to see if rollback is possible (Supabase does not provide an automatic rollback for service role; therefore you must have replaced the key quickly or restore from backups). The safest approach is to update services immediately after rotation.

Security notes
- Never commit keys to source control. Use your deployment platform secrets store.
- After a successful rotation and verification, consider rotating any other long-lived secrets on the same cadence.
Rotation steps for the `SUPABASE_SERVICE_ROLE_KEY`

1) Prepare a maintenance window and ensure no critical jobs are running that rely on the service-role key.

2) In the Supabase dashboard:
   - Open your project → Settings → API.
   - Click "Regenerate" (or similar) for the Service Role Key to generate a new key. Copy the new key securely.

3) Update secrets in all places that need the service-role key (CI/CD, deployment secrets, local .env for migration tools):
   - In CI: update the variable `SUPABASE_SERVICE_ROLE_KEY` to the new value.
   - Locally (for testing): update your environment or `.env` (do not commit the key).

4) Verify the new key by running the smoke-test script:

```powershell
# Windows PowerShell example
$env:SUPABASE_URL = "https://<project>.supabase.co"
$env:SUPABASE_SERVICE_ROLE_KEY = "<NEW_SERVICE_ROLE_KEY>"
node scripts/migrate/smoke-test.js
```

or (bash):

```bash
export SUPABASE_URL="https://<project>.supabase.co"
export SUPABASE_SERVICE_ROLE_KEY="<NEW_SERVICE_ROLE_KEY>"
node scripts/migrate/smoke-test.js
```

5) Confirm migration/operations work as expected. When verification is complete, remove or rotate any copies of the old key. If you prefer, keep the old key for a short rollback window and delete it after confirmation.

6) Audit logs: check Supabase project's logs for unexpected errors after rotation.

Notes:
- The service-role key is highly privileged; do not expose it in client-side code or commit it to the repo.
- For normal runtime the frontend should only use the `anon` or user JWTs; service-role key is only for server-side migration or admin tasks.
