#!/bin/sh
# Applies the migrations to a throwaway local PostgreSQL database (with a
# stand-in for Supabase's auth schema) and runs the account tests.
# Usage: PGHOST=... PGPORT=... PGUSER=postgres sh supabase/tests/run.sh
set -e
dir=$(cd "$(dirname "$0")" && pwd)
db=seofonic_accounts_test
run() { psql -v ON_ERROR_STOP=1 -q -X -d "$db" -f "$1"; }
dropdb --if-exists "$db" 2>/dev/null
createdb "$db"
run "$dir/auth_shim.sql"
run "$dir/../migrations/202612120001_private_workspaces.sql"
run "$dir/seed_before_accounts.sql"
run "$dir/../migrations/202612150001_accounts.sql"
run "$dir/../migrations/202612150003_owner_reads_new_site.sql"
run "$dir/accounts_test.sql"
run "$dir/../migrations/202612150002_profiles.sql"
run "$dir/profiles_test.sql"
run "$dir/../migrations/20261222160000_email_reports.sql"
run "$dir/emails_test.sql"
dropdb "$db"
echo "Account tests passed."
