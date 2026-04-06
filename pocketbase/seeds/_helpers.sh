#!/usr/bin/env bash
# Shared helper functions for seed scripts.
# Source this file at the top of every seed script:
#   source "$(dirname "$0")/_helpers.sh"

set -euo pipefail

SEED_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PB_DIR="$(cd "$SEED_DIR/.." && pwd)"
PB_URL="${PB_URL:-http://127.0.0.1:8090}"

AUTH_TOKEN=""

# ─── Logging ──────────────────────────────────────────────────────────────────

info() { echo "── $1"; }
fail() { echo "FAIL: $1" >&2; exit 1; }

# ─── JSON ─────────────────────────────────────────────────────────────────────

# Extract a JSON string value by key (no jq needed).
# Usage: json_val "key" "$json_string"
json_val() {
  local key="$1" input="$2"
  echo "$input" | grep -o "\"${key}\":[[:space:]]*\"[^\"]*\"" | head -1 \
    | sed "s/\"${key}\":[[:space:]]*\"//;s/\"$//"
}

# ─── HTTP ─────────────────────────────────────────────────────────────────────

# Low-level curl wrapper. Returns body + HTTP status on last line.
# Usage: api METHOD /path [token] [body]
api() {
  local method="$1" path="$2" token="${3:-}" body="${4:-}"
  local args=(-sf -w "\n%{http_code}" -X "$method" -H "Content-Type: application/json")
  [[ -n "$token" ]] && args+=(-H "Authorization: $token")
  [[ -n "$body" ]] && args+=(-d "$body")
  curl "${args[@]}" "${PB_URL}${path}"
}

# Like api(), but aborts on non-2xx status.
# Usage: api_check "description" METHOD /path [token] [body]
api_check() {
  local label="$1" method="$2" path="$3" token="${4:-}" body="${5:-}"
  local raw status resp
  raw="$(api "$method" "$path" "$token" "$body" 2>&1)" || true
  status="$(echo "$raw" | tail -1)"
  resp="$(echo "$raw" | sed '$d')"
  if [[ "$status" -lt 200 || "$status" -ge 300 ]]; then
    echo "  Response: $resp" >&2
    fail "$label returned HTTP $status"
  fi
  echo "$resp"
}

# ─── Superuser ────────────────────────────────────────────────────────────────

# Create a superuser via CLI and authenticate via API.
# Sets the global AUTH_TOKEN variable.
# Usage: setup_superuser "admin@test.local" "testpass123456"
setup_superuser() {
  local email="$1" password="$2"

  info "Creating superuser ($email) ..."
  (cd "$PB_DIR" && go run . superuser upsert "$email" "$password" 2>&1 | tail -1)

  info "Authenticating as superuser ..."
  local resp
  resp="$(api_check "superuser auth" POST "/api/collections/_superusers/auth-with-password" "" \
    "{\"identity\":\"$email\",\"password\":\"$password\"}")"
  AUTH_TOKEN="$(json_val "token" "$resp")"
  [[ -z "$AUTH_TOKEN" ]] && fail "Could not extract superuser token"
  info "Superuser authenticated"
}
