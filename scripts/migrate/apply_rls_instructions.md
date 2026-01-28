Apply RLS instructions

1) Backup first (recommended): use the dashboard Snapshot or `pg_dump` as described in MIGRATION_COMPLETE.md.

2) Two ways to apply the SQL below:

- Paste the contents of `db/migrations/004_enable_rls_and_policies.sql` into the Supabase SQL editor and run.

- Or run via `psql` if you have DB connection string (see example). Example:

```powershell
$env:PGPASSWORD = '<DB_PASSWORD>'
psql "postgresql://<DB_USER>@<DB_HOST>:<DB_PORT>/<DB_NAME>" -f db/migrations/004_enable_rls_and_policies.sql
```

3) After applying, immediately run the frontend verification script with the ANON key:

```powershell
$env:SUPABASE_URL="https://<project>.supabase.co"
$env:SUPABASE_ANON_KEY="<ANON_KEY>"
node scripts/migrate/verify-frontend-access.cjs
```

4) If the frontend breaks (requests blocked), you can temporarily disable RLS on the affected table:

```sql
ALTER TABLE public.<table> DISABLE ROW LEVEL SECURITY;
```

5) After successful verification, rotate the `service_role` key via the Supabase Dashboard (Project Settings → API → Service Key → Rotate) and update all systems that used it.
