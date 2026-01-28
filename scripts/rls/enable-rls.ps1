# PowerShell helper to apply db/migrations/003_rls.sql
$SqlFile = Join-Path $PSScriptRoot "..\..\db\migrations\003_rls.sql"
if (-not (Test-Path $SqlFile)) {
  Write-Error "SQL file not found: $SqlFile"
  exit 1
}
# If supabase CLI is available, use it (pipe file contents to CLI)
if (Get-Command supabase -ErrorAction SilentlyContinue) {
  Write-Output "supabase CLI found — streaming SQL to 'supabase db query'"
  Get-Content -Raw $SqlFile | supabase db query
  exit $LASTEXITCODE
}
# If psql is available, require PG env vars
if (Get-Command psql -ErrorAction SilentlyContinue) {
  if (-not $env:PGHOST) {
    Write-Output "Please set PGHOST, PGPORT, PGDATABASE, PGUSER and PGPASSWORD environment variables for psql, or run the SQL in the Supabase SQL editor."
    exit 2
  }
  $pgHost = $env:PGHOST
  $pgPort = if ($env:PGPORT) { $env:PGPORT } else { 5432 }
  $pgDb = $env:PGDATABASE
  $pgUser = $env:PGUSER
  Write-Output "Running psql -h $pgHost -p $pgPort -U $pgUser -d $pgDb -f $SqlFile"
  & psql -h $pgHost -p $pgPort -U $pgUser -d $pgDb -f $SqlFile
  exit $LASTEXITCODE
}

Write-Output "No supabase CLI or psql found. Open Supabase Dashboard → SQL Editor and paste the contents of:"
Write-Output $SqlFile
Write-Output "Then run."
