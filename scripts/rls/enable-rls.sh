#!/usr/bin/env bash
# Enable RLS using supabase CLI or psql. Fallback: print instructions to paste into Supabase SQL editor.
set -e
SQL_FILE="db/migrations/003_rls.sql"
if [ ! -f "$SQL_FILE" ]; then
  echo "SQL file not found: $SQL_FILE"
  exit 1
fi
if command -v supabase >/dev/null 2>&1; then
  echo "supabase CLI found — running: supabase db query < $SQL_FILE"
  supabase db query < "$SQL_FILE"
  exit 0
fi
if command -v psql >/dev/null 2>&1; then
  if [ -z "$SUPABASE_URL" ] || [ -z "$SUPABASE_SERVICE_ROLE_KEY" ]; then
    echo "Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in environment to use psql approach."
    echo "Alternatively, paste $SQL_FILE into Supabase SQL editor."
    exit 2
  fi
  # NOTE: Using psql requires the low-level DB connection info (host, port, db, user, password).
  if [ -z "$PGHOST" ]; then
    echo "Please set PGHOST, PGPORT, PGDATABASE, PGUSER and PGPASSWORD (or use supabase CLI or SQL editor)."
    echo "Supabase SQL Editor: open the SQL editor in the dashboard and run $SQL_FILE contents."
    exit 3
  fi
  echo "Running psql -f $SQL_FILE"
  psql -h "$PGHOST" -p "${PGPORT:-5432}" -U "$PGUSER" -d "$PGDATABASE" -f "$SQL_FILE"
  exit $?
fi

# Fallback: print guidance
echo "Neither 'supabase' CLI nor 'psql' found in PATH."
echo "Open the Supabase Dashboard → SQL Editor and paste the contents of $SQL_FILE, then run."
exit 4
