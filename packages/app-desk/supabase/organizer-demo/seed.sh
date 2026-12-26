#!/bin/sh
# Fills the organizer of an account in a workspace of the local instance with demo content (`seed.sql`):
#   ./seed.sh <the account's email address> <the workspace's slug>
set -e

if [ $# -ne 2 ]; then
  echo "Usage: $0 <email> <workspace>" >&2
  exit 1
fi

docker exec -i supabase_db_pico-apps psql -U postgres -v ON_ERROR_STOP=1 -v email="$1" -v tenant="$2" \
  < "$(dirname "$0")/seed.sql"
