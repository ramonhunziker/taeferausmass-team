#!/bin/bash
# Startet Postgres, PostgREST und den Testserver. Braucht postgres 16 und PGRST_BIN.
set -e; cd "$(dirname "$0")"; D=${D:-/tmp/taefer-pg}; B=/usr/lib/postgresql/16/bin
if [ ! -d $D ]; then mkdir -p $D; chown postgres $D; su postgres -c "$B/initdb -D $D/d -A trust >/dev/null"; fi
su postgres -c "$B/pg_ctl -D $D/d -o '-p 5499 -k /tmp' -l $D/log -w start" >/dev/null || true
psql -h /tmp -p 5499 -U postgres -qc 'drop database if exists t with (force)' -c 'create database t' 
for r in authenticator anon authenticated; do psql -h /tmp -p 5499 -U postgres -qc "drop role if exists $r"; done
export DB=postgresql://postgres@127.0.0.1:5499/t
psql $DB -q -v ON_ERROR_STOP=1 -f stub.sql -f ../datenbank/schema.sql -f ../datenbank/schema.sql 2>&1 | grep -v NOTICE || true
cat > $D/p.conf <<X
db-uri = "postgresql://authenticator:x@127.0.0.1:5499/t"
db-schemas = "public"
db-anon-role = "anon"
jwt-secret = "geheimgeheimgeheimgeheimgeheim1234"
server-port = 3999
X
X=$(cat $D/pids 2>/dev/null || true); [ -n "$X" ] && kill $X 2>/dev/null && sleep 1 || true
nohup $PGRST_BIN $D/p.conf >$D/pgrst.log 2>&1 & echo $! > $D/pids
nohup node server.mjs >$D/srv.log 2>&1 & echo $! >> $D/pids
sleep 2; cat $D/srv.log
