#!/usr/bin/env bash
# basic — Erstellt einen Superuser und einen Test-User.
#
# Credentials:
#   Superuser:  admin@test.local / testpass123456
#   User:       user@test.local  / testpass123
source "$(dirname "$0")/_helpers.sh"

# ─── Configuration ────────────────────────────────────────────────────────────

SUPERUSER_EMAIL="admin@test.local"
SUPERUSER_PASS="testpass123456"

USER_EMAIL="user@test.local"
USER_PASS="testpass123"
USER_NAME="Test User"

# ─── Seed ─────────────────────────────────────────────────────────────────────

setup_superuser "$SUPERUSER_EMAIL" "$SUPERUSER_PASS"

info "Creating test user ..."
USER_RESP="$(api_check "create user" POST "/api/collections/users/records" "$AUTH_TOKEN" \
  "{\"email\":\"$USER_EMAIL\",\"password\":\"$USER_PASS\",\"passwordConfirm\":\"$USER_PASS\",\"name\":\"$USER_NAME\",\"verified\":true}")"
USER_ID="$(json_val "id" "$USER_RESP")"
info "User created: $USER_ID"

# ─── Summary ──────────────────────────────────────────────────────────────────

echo ""
echo "=== Seed complete ==="
echo ""
echo "Users:"
echo "  Superuser: $SUPERUSER_EMAIL / $SUPERUSER_PASS"
echo "  User:      $USER_EMAIL / $USER_PASS"
