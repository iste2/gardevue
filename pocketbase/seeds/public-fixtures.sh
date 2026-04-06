#!/usr/bin/env bash
# public-fixtures — Erstellt alle Fixture-Bilder als öffentliche Items.
#
# Erstellt:
#   Superuser:  admin@test.local / testpass123456
#   User:       showcase@test.local / testpass123
#   27 öffentliche Items (eines pro Fixture-Bild)
source "$(dirname "$0")/_helpers.sh"

FIXTURES_DIR="$SEED_DIR/fixtures"

# ─── Configuration ────────────────────────────────────────────────────────────

SUPERUSER_EMAIL="admin@test.local"
SUPERUSER_PASS="testpass123456"

USER_EMAIL="showcase@test.local"
USER_PASS="testpass123"
USER_NAME="Showcase"

# ─── Helpers ──────────────────────────────────────────────────────────────────

# Upload an item with an image via multipart/form-data.
# Usage: upload_item "token" "description" "owner_id" "public" "/path/to/image.jpg"
upload_item() {
  local token="$1" description="$2" owner="$3" public="$4" image_path="$5"
  local raw status resp
  raw="$(curl -sf -w "\n%{http_code}" -X POST \
    -H "Authorization: $token" \
    -F "description=$description" \
    -F "owner=$owner" \
    -F "public=$public" \
    -F "image=@$image_path" \
    "${PB_URL}/api/collections/items/records" 2>&1)" || true
  status="$(echo "$raw" | tail -1)"
  resp="$(echo "$raw" | sed '$d')"
  if [[ "$status" -lt 200 || "$status" -ge 300 ]]; then
    echo "  Response: $resp" >&2
    fail "upload_item returned HTTP $status"
  fi
  echo "$resp"
}

# ─── 1. Superuser ────────────────────────────────────────────────────────────

setup_superuser "$SUPERUSER_EMAIL" "$SUPERUSER_PASS"

# ─── 2. User ─────────────────────────────────────────────────────────────────

info "Creating showcase user ..."
USER_RESP="$(api_check "create user" POST "/api/collections/users/records" "$AUTH_TOKEN" \
  "{\"email\":\"$USER_EMAIL\",\"password\":\"$USER_PASS\",\"passwordConfirm\":\"$USER_PASS\",\"name\":\"$USER_NAME\",\"verified\":true}")"
USER_ID="$(json_val "id" "$USER_RESP")"
info "User created: $USER_ID"

# Authenticate as the showcase user (items must be created by their owner)
info "Authenticating showcase user ..."
USER_TOKEN_RESP="$(api_check "user auth" POST "/api/collections/users/auth-with-password" "" \
  "{\"identity\":\"$USER_EMAIL\",\"password\":\"$USER_PASS\"}")"
USER_TOKEN="$(json_val "token" "$USER_TOKEN_RESP")"

# ─── 3. Upload all fixture images as public items ────────────────────────────

ITEM_COUNT=0

for image_path in "$FIXTURES_DIR"/*.jpg; do
  filename="$(basename "$image_path")"
  # Use the filename (without extension) as description
  description="${filename%.jpg}"

  info "Uploading $filename ..."
  RESP="$(upload_item "$USER_TOKEN" "$description" "$USER_ID" "true" "$image_path")"
  ITEM_ID="$(json_val "id" "$RESP")"
  info "  Item created: $ITEM_ID"
  ITEM_COUNT=$((ITEM_COUNT + 1))
done

# ─── Summary ──────────────────────────────────────────────────────────────────

echo ""
echo "=== Seed complete ==="
echo ""
echo "Users:"
echo "  Superuser: $SUPERUSER_EMAIL / $SUPERUSER_PASS"
echo "  User:      $USER_EMAIL / $USER_PASS"
echo ""
echo "Items: $ITEM_COUNT public items created (one per fixture image)"
