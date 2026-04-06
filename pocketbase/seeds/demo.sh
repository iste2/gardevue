#!/usr/bin/env bash
# demo — Erstellt Superuser, zwei User, Items mit Bildern, Collections und Zuordnungen.
source "$(dirname "$0")/_helpers.sh"

FIXTURES_DIR="$SEED_DIR/fixtures"

# ─── Credentials ─────────────────────────────────────────────────────────────

SUPERUSER_EMAIL="admin@test.local"
SUPERUSER_PASS="testpass123456"

ALICE_EMAIL="alice@test.local"
ALICE_PASS="testpass123"
ALICE_NAME="Alice"

BOB_EMAIL="bob@test.local"
BOB_PASS="testpass123"
BOB_NAME="Bob"

# ─── Fixture images ─────────────────────────────────────────────────────────

IMG_ALICE_1="$FIXTURES_DIR/brauner-geflochtener-guertel-mit-silberschnalle.jpg"
IMG_ALICE_2="$FIXTURES_DIR/brauner-tweed-sakko-mit-fischgraetmuster.jpg"
IMG_BOB_1="$FIXTURES_DIR/hellblaues-jeanshemd-mit-button-down-kragen.jpg"

# ─── Helpers ─────────────────────────────────────────────────────────────────

# Authenticate a regular user and print the token.
# Usage: user_auth "email" "password"
user_auth() {
  local email="$1" password="$2"
  local resp
  resp="$(api_check "user auth $email" POST "/api/collections/users/auth-with-password" "" \
    "{\"identity\":\"$email\",\"password\":\"$password\"}")"
  json_val "token" "$resp"
}

# Upload an item with an image via multipart/form-data.
# Usage: upload_item "token" "description" "owner_id" "true|false" "/path/to/image.jpg"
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

# ─── 2. Users ────────────────────────────────────────────────────────────────

info "Creating user Alice ..."
ALICE_RESP="$(api_check "create Alice" POST "/api/collections/users/records" "$AUTH_TOKEN" \
  "{\"email\":\"$ALICE_EMAIL\",\"password\":\"$ALICE_PASS\",\"passwordConfirm\":\"$ALICE_PASS\",\"name\":\"$ALICE_NAME\",\"verified\":true}")"
ALICE_ID="$(json_val "id" "$ALICE_RESP")"
info "Alice created: $ALICE_ID"

info "Creating user Bob ..."
BOB_RESP="$(api_check "create Bob" POST "/api/collections/users/records" "$AUTH_TOKEN" \
  "{\"email\":\"$BOB_EMAIL\",\"password\":\"$BOB_PASS\",\"passwordConfirm\":\"$BOB_PASS\",\"name\":\"$BOB_NAME\",\"verified\":true}")"
BOB_ID="$(json_val "id" "$BOB_RESP")"
info "Bob created: $BOB_ID"

# ─── 3. User tokens ─────────────────────────────────────────────────────────

info "Authenticating Alice ..."
ALICE_TOKEN="$(user_auth "$ALICE_EMAIL" "$ALICE_PASS")"

info "Authenticating Bob ..."
BOB_TOKEN="$(user_auth "$BOB_EMAIL" "$BOB_PASS")"

# ─── 4. Items ────────────────────────────────────────────────────────────────

info "Creating Alice's public item ..."
ALICE_ITEM1_RESP="$(upload_item "$ALICE_TOKEN" "Brauner geflochtener Gürtel mit Silberschnalle" "$ALICE_ID" "true" "$IMG_ALICE_1")"
ALICE_ITEM1_ID="$(json_val "id" "$ALICE_ITEM1_RESP")"
info "Alice item 1 (public): $ALICE_ITEM1_ID"

info "Creating Alice's private item ..."
ALICE_ITEM2_RESP="$(upload_item "$ALICE_TOKEN" "Brauner Tweed-Sakko mit Fischgrätmuster" "$ALICE_ID" "false" "$IMG_ALICE_2")"
ALICE_ITEM2_ID="$(json_val "id" "$ALICE_ITEM2_RESP")"
info "Alice item 2 (private): $ALICE_ITEM2_ID"

info "Creating Bob's public item ..."
BOB_ITEM1_RESP="$(upload_item "$BOB_TOKEN" "Hellblaues Jeanshemd mit Button-Down-Kragen" "$BOB_ID" "true" "$IMG_BOB_1")"
BOB_ITEM1_ID="$(json_val "id" "$BOB_ITEM1_RESP")"
info "Bob item 1 (public): $BOB_ITEM1_ID"

# ─── 5. Collections ─────────────────────────────────────────────────────────

info "Creating Alice's collection ..."
ALICE_COLL_RESP="$(api_check "create Alice collection" POST "/api/collections/collections/records" "$ALICE_TOKEN" \
  "{\"name\":\"Lieblingsstücke\",\"owner\":\"$ALICE_ID\"}")"
ALICE_COLL_ID="$(json_val "id" "$ALICE_COLL_RESP")"
info "Alice collection: $ALICE_COLL_ID"

info "Creating Bob's collection ..."
BOB_COLL_RESP="$(api_check "create Bob collection" POST "/api/collections/collections/records" "$BOB_TOKEN" \
  "{\"name\":\"Alltag\",\"owner\":\"$BOB_ID\"}")"
BOB_COLL_ID="$(json_val "id" "$BOB_COLL_RESP")"
info "Bob collection: $BOB_COLL_ID"

# ─── 6. Collection items ────────────────────────────────────────────────────

info "Adding Alice's public item to her collection ..."
api_check "Alice collection_item" POST "/api/collections/collection_items/records" "$ALICE_TOKEN" \
  "{\"collection_ref\":\"$ALICE_COLL_ID\",\"item\":\"$ALICE_ITEM1_ID\"}" > /dev/null

info "Adding Alice's public item to Bob's collection ..."
api_check "Bob collection_item 1" POST "/api/collections/collection_items/records" "$BOB_TOKEN" \
  "{\"collection_ref\":\"$BOB_COLL_ID\",\"item\":\"$ALICE_ITEM1_ID\"}" > /dev/null

info "Adding Bob's item to Bob's collection ..."
api_check "Bob collection_item 2" POST "/api/collections/collection_items/records" "$BOB_TOKEN" \
  "{\"collection_ref\":\"$BOB_COLL_ID\",\"item\":\"$BOB_ITEM1_ID\"}" > /dev/null

# ─── 7. Summary ──────────────────────────────────────────────────────────────

echo ""
echo "=== Seed complete ==="
echo ""
echo "Users:"
echo "  Superuser: $SUPERUSER_EMAIL / $SUPERUSER_PASS"
echo "  Alice:     $ALICE_EMAIL / $ALICE_PASS  (ID: $ALICE_ID)"
echo "  Bob:       $BOB_EMAIL / $BOB_PASS  (ID: $BOB_ID)"
echo ""
echo "Items:"
echo "  Alice item 1 (public):  $ALICE_ITEM1_ID"
echo "  Alice item 2 (private): $ALICE_ITEM2_ID"
echo "  Bob item 1 (public):    $BOB_ITEM1_ID"
echo ""
echo "Collections:"
echo "  Alice 'Lieblingsstücke': $ALICE_COLL_ID"
echo "  Bob 'Alltag':            $BOB_COLL_ID"
