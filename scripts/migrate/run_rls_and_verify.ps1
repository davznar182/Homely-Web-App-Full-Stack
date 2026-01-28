<#
Run this script to apply RLS SQL and execute verification smoke-tests.

Preconditions:
- Install `supabase` CLI OR have `psql` available and `DATABASE_URL` env var set.
- Node and dependencies for smoke tests installed (`npm install`).
- You must have permissions to run the SQL against the target DB.

Usage examples:
powershell
$env:SUPABASE_URL = "https://<project>.supabase.co"
$env:SUPABASE_ANON_KEY = "<ANON_KEY>"
$env:SUPABASE_SERVICE_ROLE_KEY = "<SERVICE_ROLE_KEY>"
$env:DATABASE_URL = "postgres://..."
.
./scripts/migrate/run_rls_and_verify.ps1

#>
param()

Write-Host "Applying RLS SQL and running smoke tests..."

if (Get-Command supabase -ErrorAction SilentlyContinue) {
    Write-Host "Using supabase CLI to run SQL"
    supabase db query --file db/migrations/004_enable_rls_and_policies.sql
} elseif ($env:DATABASE_URL) {
    Write-Host "Using psql via DATABASE_URL"
    psql $env:DATABASE_URL -f db/migrations/004_enable_rls_and_policies.sql
} else {
    Write-Error "No method to run SQL: install supabase CLI or set DATABASE_URL for psql."
    exit 2
}

if ($LASTEXITCODE -ne 0) {
    Write-Error "Applying SQL failed. Aborting verification."
    exit 3
}

Write-Host "Running verification scripts..."

if (-not (Test-Path node_modules)) { Write-Host "Installing npm deps..."; npm install }

Write-Host "Running frontend access verification (ANON)..."
node scripts/migrate/verify-frontend-access.cjs

Write-Host "Running full smoke tests (SERVICE_ROLE)..."
node scripts/migrate/full-smoke.cjs

Write-Host "Done. Inspect outputs above for PASS/FAIL."
