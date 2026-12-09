#!/usr/bin/env bash
# One-time setup of the Deno backend on a fresh Vultr Ubuntu 24.04 server (docs/27).
# Runs the API + MCP (uvicorn), the graph-run worker and the scheduler (taskiq) as systemd services,
# a local Redis for the job queue, and Caddy for HTTPS.
#
#   ssh root@<server-ip>
#   curl -fsSL https://raw.githubusercontent.com/Atul-Chahar/DENO/<branch>/deploy/vultr/setup.sh -o setup.sh
#   DENO_API_HOST=api.example.com BRANCH=<branch> bash setup.sh
#
# DENO_API_HOST: the API's public hostname. No domain yet? Use <ip-with-dashes>.sslip.io,
# e.g. 203-0-113-7.sslip.io; Caddy still gets a real HTTPS certificate for it.
# Safe to run again: it updates the code and restarts the services.
set -euo pipefail

: "${DENO_API_HOST:?set DENO_API_HOST, e.g. DENO_API_HOST=203-0-113-7.sslip.io}"
REPO_URL="${REPO_URL:-https://github.com/Atul-Chahar/DENO.git}"
BRANCH="${BRANCH:-main}"
APP_DIR=/opt/deno
APP_USER=deno

echo "==> packages"
export DEBIAN_FRONTEND=noninteractive
apt-get update -q
apt-get install -y -q git curl ca-certificates debian-keyring debian-archive-keyring apt-transport-https \
  gnupg ufw redis-server
if ! command -v caddy >/dev/null; then
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/gpg.key' | gpg --dearmor -o /usr/share/keyrings/caddy-stable-archive-keyring.gpg
  curl -1sLf 'https://dl.cloudsmith.io/public/caddy/stable/debian.deb.txt' > /etc/apt/sources.list.d/caddy-stable.list
  apt-get update -q && apt-get install -y -q caddy
fi

echo "==> redis (local only: the job queue lives here)"
sed -i 's/^supervised .*/supervised systemd/' /etc/redis/redis.conf
sed -i 's/^bind .*/bind 127.0.0.1 -::1/' /etc/redis/redis.conf
systemctl enable --now redis-server

echo "==> firewall: ssh + https only"
ufw allow OpenSSH
ufw allow 80/tcp
ufw allow 443/tcp
ufw --force enable

echo "==> app user and code"
git config --global --add safe.directory "$APP_DIR" 2>/dev/null || true
id -u "$APP_USER" >/dev/null 2>&1 || useradd --system --create-home --home-dir /home/$APP_USER --shell /bin/bash $APP_USER
if [ ! -d "$APP_DIR/.git" ]; then
  git clone --branch "$BRANCH" "$REPO_URL" "$APP_DIR"
else
  git -C "$APP_DIR" fetch origin "$BRANCH" && git -C "$APP_DIR" checkout "$BRANCH" && git -C "$APP_DIR" reset --hard "origin/$BRANCH"
fi
chown -R $APP_USER:$APP_USER "$APP_DIR"

echo "==> python (uv)"
sudo -u $APP_USER -H bash -lc 'command -v uv >/dev/null || curl -LsSf https://astral.sh/uv/install.sh | sh'
sudo -u $APP_USER -H bash -lc "cd $APP_DIR && ~/.local/bin/uv sync --frozen --no-default-groups"

echo "==> settings"
if [ ! -f "$APP_DIR/.env" ]; then
  cp "$APP_DIR/deploy/vultr/env.example" "$APP_DIR/.env"
  sed -i "s#^API_URL=.*#API_URL=https://$DENO_API_HOST#" "$APP_DIR/.env"
  chown $APP_USER:$APP_USER "$APP_DIR/.env"
  chmod 600 "$APP_DIR/.env"
  echo "!! Fill in $APP_DIR/.env (copy the values from Vercel), then run this script again."
  NEED_ENV=1
fi

echo "==> services"
install -m 644 "$APP_DIR"/deploy/vultr/deno-*.service /etc/systemd/system/
sed "s#{\$DENO_API_HOST}#$DENO_API_HOST#" "$APP_DIR/deploy/vultr/Caddyfile" > /etc/caddy/Caddyfile
systemctl daemon-reload
systemctl enable deno-api deno-worker deno-scheduler
systemctl reload caddy || systemctl restart caddy

if [ "${NEED_ENV:-0}" = 1 ]; then
  exit 0
fi

echo "==> database migrations (shared Supabase DB: additive only)"
# The app reads /opt/deno/.env itself (never shell-sourced: passwords may contain & or $).
sudo -u $APP_USER -H bash -lc "cd $APP_DIR && ./.venv/bin/alembic upgrade head"

systemctl restart deno-api deno-worker deno-scheduler
sleep 5
curl -fsS http://127.0.0.1:8000/healthz && echo
echo "Done. Check: curl https://$DENO_API_HOST/readyz"
