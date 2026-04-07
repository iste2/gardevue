#!/usr/bin/env bash
# stilberater — Seed mit 5 Items + 1 Model in einer Collection zum Testen des Stilberaters.
source "$(dirname "$0")/_helpers.sh"

FIXTURES_DIR="$SEED_DIR/fixtures"

# ─── Credentials ─────────────────────────────────────────────────────────────

SUPERUSER_EMAIL="admin@test.local"
SUPERUSER_PASS="testpass123456"

ALICE_EMAIL="alice@test.local"
ALICE_PASS="testpass123"
ALICE_NAME="Alice"

# ─── Helpers ─────────────────────────────────────────────────────────────────

user_auth() {
  local email="$1" password="$2"
  local resp
  resp="$(api_check "user auth $email" POST "/api/collections/users/auth-with-password" "" \
    "{\"identity\":\"$email\",\"password\":\"$password\"}")"
  json_val "token" "$resp"
}

upload_model() {
  local token="$1" name="$2" owner="$3" gender="$4" body_type="$5" height="$6" public="$7" image_path="$8"
  local raw status resp
  raw="$(curl -sf -w "\n%{http_code}" -X POST \
    -H "Authorization: $token" \
    -F "name=$name" \
    -F "owner=$owner" \
    -F "gender=$gender" \
    -F "body_type=$body_type" \
    -F "height=$height" \
    -F "public=$public" \
    -F "face_image=@$image_path" \
    "${PB_URL}/api/collections/models/records" 2>&1)" || true
  status="$(echo "$raw" | tail -1)"
  resp="$(echo "$raw" | sed '$d')"
  if [[ "$status" -lt 200 || "$status" -ge 300 ]]; then
    echo "  Response: $resp" >&2
    fail "upload_model returned HTTP $status"
  fi
  echo "$resp"
}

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

# ─── 2. User ────────────────────────────────────────────────────────────────

info "Creating user Alice ..."
ALICE_RESP="$(api_check "create Alice" POST "/api/collections/users/records" "$AUTH_TOKEN" \
  "{\"email\":\"$ALICE_EMAIL\",\"password\":\"$ALICE_PASS\",\"passwordConfirm\":\"$ALICE_PASS\",\"name\":\"$ALICE_NAME\",\"verified\":true}")"
ALICE_ID="$(json_val "id" "$ALICE_RESP")"
info "Alice created: $ALICE_ID"

info "Authenticating Alice ..."
ALICE_TOKEN="$(user_auth "$ALICE_EMAIL" "$ALICE_PASS")"

# ─── 3. Items (5 Kleidungsstücke für ein komplettes Outfit) ─────────────────

info "Creating 5 items ..."

ITEM1_RESP="$(upload_item "$ALICE_TOKEN" "Beige Chino-Hose, schmaler Schnitt" "$ALICE_ID" "false" "$FIXTURES_DIR/beige-chino-hose-schmaler-schnitt.jpg")"
ITEM1_ID="$(json_val "id" "$ITEM1_RESP")"
info "Item 1 (Hose): $ITEM1_ID"

ITEM2_RESP="$(upload_item "$ALICE_TOKEN" "Hellblaues Jeanshemd mit Button-Down-Kragen" "$ALICE_ID" "false" "$FIXTURES_DIR/hellblaues-jeanshemd-mit-button-down-kragen.jpg")"
ITEM2_ID="$(json_val "id" "$ITEM2_RESP")"
info "Item 2 (Hemd): $ITEM2_ID"

ITEM3_RESP="$(upload_item "$ALICE_TOKEN" "Beiger Kaschmir-Rundhalspullover" "$ALICE_ID" "false" "$FIXTURES_DIR/beiger-kaschmir-rundhalspullover.jpg")"
ITEM3_ID="$(json_val "id" "$ITEM3_RESP")"
info "Item 3 (Pullover): $ITEM3_ID"

ITEM4_RESP="$(upload_item "$ALICE_TOKEN" "Brauner geflochtener Gürtel mit Silberschnalle" "$ALICE_ID" "false" "$FIXTURES_DIR/brauner-geflochtener-guertel-mit-silberschnalle.jpg")"
ITEM4_ID="$(json_val "id" "$ITEM4_RESP")"
info "Item 4 (Gürtel): $ITEM4_ID"

ITEM5_RESP="$(upload_item "$ALICE_TOKEN" "Dunkelbraune Wildleder-Chelsea-Boots" "$ALICE_ID" "false" "$FIXTURES_DIR/dunkelbraune-wildleder-chelsea-boots.jpg")"
ITEM5_ID="$(json_val "id" "$ITEM5_RESP")"
info "Item 5 (Schuhe): $ITEM5_ID"

# ─── 4. Model ──────────────────────────────────────────────────────────────

info "Creating model ..."
MODEL_RESP="$(upload_model "$ALICE_TOKEN" "Smart Casual" "$ALICE_ID" "male" "mesomorph" "180" "false" "$FIXTURES_DIR/persons/mann-braune-haare.jpg")"
MODEL_ID="$(json_val "id" "$MODEL_RESP")"
info "Model: $MODEL_ID"

# ─── 5. Collection mit allen Items + Model ─────────────────────────────────

info "Creating collection ..."
COLL_RESP="$(api_check "create collection" POST "/api/collections/collections/records" "$ALICE_TOKEN" \
  "{\"name\":\"Herbst-Look\",\"owner\":\"$ALICE_ID\"}")"
COLL_ID="$(json_val "id" "$COLL_RESP")"
info "Collection: $COLL_ID"

for ITEM_ID in "$ITEM1_ID" "$ITEM2_ID" "$ITEM3_ID" "$ITEM4_ID" "$ITEM5_ID"; do
  api_check "collection_item $ITEM_ID" POST "/api/collections/collection_items/records" "$ALICE_TOKEN" \
    "{\"collection_ref\":\"$COLL_ID\",\"item\":\"$ITEM_ID\"}" > /dev/null
done
info "All items added to collection"

api_check "collection_model" POST "/api/collections/collection_models/records" "$ALICE_TOKEN" \
  "{\"collection_ref\":\"$COLL_ID\",\"model\":\"$MODEL_ID\"}" > /dev/null
info "Model added to collection"

# ─── 6. Summary ─────────────────────────────────────────────────────────────

echo ""
echo "=== Seed complete ==="
echo ""
echo "Users:"
echo "  Superuser: $SUPERUSER_EMAIL / $SUPERUSER_PASS"
echo "  Alice:     $ALICE_EMAIL / $ALICE_PASS  (ID: $ALICE_ID)"
echo ""
echo "Items (5):"
echo "  1. Hose:     $ITEM1_ID"
echo "  2. Hemd:     $ITEM2_ID"
echo "  3. Pullover: $ITEM3_ID"
echo "  4. Gürtel:   $ITEM4_ID"
echo "  5. Schuhe:   $ITEM5_ID"
echo ""
echo "Model: $MODEL_ID"
echo "Collection 'Herbst-Look': $COLL_ID"
