#!/usr/bin/env bash
# Starts (and on first run creates) a private PostgreSQL cluster for Elite Events on port 5433.
# Optional: any PostgreSQL 14+ works, just point DATABASE_URL at it.
set -euo pipefail
BIN=$(ls -d /usr/lib/postgresql/*/bin 2>/dev/null | sort -V | tail -1 || true)
[ -x "$BIN/pg_ctl" ] || BIN=$(dirname "$(command -v pg_ctl)")
DATA="${ES_PGDATA:-$HOME/.local/share/eventsphere/pg}"
if [ ! -f "$DATA/PG_VERSION" ]; then
  mkdir -p "$DATA"
  "$BIN/initdb" -D "$DATA" -U eventsphere --auth=trust -E UTF8 >/dev/null
  NEW=1
fi
if ! "$BIN/pg_ctl" -D "$DATA" status >/dev/null 2>&1; then
  "$BIN/pg_ctl" -D "$DATA" -o "-p 5433 -k $DATA -c listen_addresses=127.0.0.1" -l "$DATA/server.log" -w start >/dev/null
fi
if [ "${NEW:-0}" = 1 ]; then
  psql -h 127.0.0.1 -p 5433 -U eventsphere -d postgres -qc "CREATE DATABASE eventsphere" -c "CREATE DATABASE eventsphere_test"
fi
echo "PostgreSQL running on 127.0.0.1:5433 (data: $DATA)"
