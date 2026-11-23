#!/usr/bin/env bash
# Reproducible local dev environment bootstrap (sandbox/dev machine only).
# Installs PostgreSQL 17, starts it, creates dev role+database (idempotent).
set -e
export DEBIAN_FRONTEND=noninteractive
sudo apt-get update -qq
sudo apt-get install -y -qq postgresql postgresql-contrib
sudo service postgresql start || true
sleep 2
sudo -u postgres psql -v ON_ERROR_STOP=1 <<'SQL'
DO $$ BEGIN
  IF NOT EXISTS (SELECT FROM pg_roles WHERE rolname='shop_dev') THEN
    CREATE ROLE shop_dev LOGIN PASSWORD 'shop_dev_local_2026';
  END IF;
END $$;
SELECT 'role ok';
SQL
sudo -u postgres psql -tAc "SELECT 1 FROM pg_database WHERE datname='industrial_shop'" | grep -q 1 \
  || sudo -u postgres psql -v ON_ERROR_STOP=1 -c "CREATE DATABASE industrial_shop OWNER shop_dev"
sudo -u postgres psql -tAc "SELECT 1 FROM pg_database WHERE datname='industrial_shop_test'" | grep -q 1 \
  || sudo -u postgres psql -v ON_ERROR_STOP=1 -c "CREATE DATABASE industrial_shop_test OWNER shop_dev"
echo "DEV-ENV-OK"
