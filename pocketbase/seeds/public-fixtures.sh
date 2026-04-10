#!/usr/bin/env bash
# public-fixtures — Erstellt alle Fixture-Bilder als öffentliche Items und Models
#                    sowie zwei Collections mit zugeordneten Items und Models.
#
# Erstellt:
#   Superuser:  admin@test.local / testpass123456
#   User:       showcase@test.local / testpass123
#   27 öffentliche Items (eines pro Fixture-Bild)
#   6 öffentliche Models (eines pro Person-Fixture)
#   2 Collections: "Herren Business" (6 Items + 3 Models), "Casual Herren" (6 Items + 3 Models)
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

# ─── Helpers (models) ────────────────────────────────────────────────────────

# Upload a model with face + optional generated full-body image.
# Usage: upload_model "token" "name" "owner_id" "gender" "body_type" "height" "true|false" "/path/to/face.jpg" ["/path/to/fullbody.png"]
upload_model() {
  local token="$1" name="$2" owner="$3" gender="$4" body_type="$5" height="$6" public="$7" face_path="$8" fullbody_path="${9:-}"
  local raw status resp
  local curl_args=(
    -sf -w "\n%{http_code}" -X POST
    -H "Authorization: $token"
    -F "name=$name"
    -F "owner=$owner"
    -F "gender=$gender"
    -F "body_type=$body_type"
    -F "height=$height"
    -F "public=$public"
    -F "face_image=@$face_path"
  )
  if [[ -n "$fullbody_path" && -f "$fullbody_path" ]]; then
    curl_args+=(-F "generated_image=@$fullbody_path")
  fi
  raw="$(curl "${curl_args[@]}" "${PB_URL}/api/collections/models/records" 2>&1)" || true
  status="$(echo "$raw" | tail -1)"
  resp="$(echo "$raw" | sed '$d')"
  if [[ "$status" -lt 200 || "$status" -ge 300 ]]; then
    echo "  Response: $resp" >&2
    fail "upload_model returned HTTP $status"
  fi
  echo "$resp"
}

# ─── 3. Upload all fixture images as public items ────────────────────────────

ITEM_COUNT=0
declare -A ITEM_IDS  # map filename (without ext) → PocketBase ID

for image_path in "$FIXTURES_DIR"/*.jpg; do
  filename="$(basename "$image_path")"
  # Use the filename (without extension) as description
  description="${filename%.jpg}"

  info "Uploading $filename ..."
  RESP="$(upload_item "$USER_TOKEN" "$description" "$USER_ID" "true" "$image_path")"
  ITEM_ID="$(json_val "id" "$RESP")"
  ITEM_IDS["$description"]="$ITEM_ID"
  info "  Item created: $ITEM_ID"
  ITEM_COUNT=$((ITEM_COUNT + 1))
done

# ─── 4. Upload person fixtures as public models ─────────────────────────────

PERSONS_DIR="$FIXTURES_DIR/persons"
FULLBODY_DIR="$FIXTURES_DIR/persons-fullbody"
MODEL_COUNT=0
declare -A MODEL_IDS  # map name → PocketBase ID

info "Creating model: Lena (frau-blond-laechelnd) ..."
RESP="$(upload_model "$USER_TOKEN" "Lena" "$USER_ID" "female" "mesomorph" "170" "true" \
  "$PERSONS_DIR/frau-blond-laechelnd.jpg" "$FULLBODY_DIR/frau-blond-laechelnd-fullbody.png")"
MODEL_IDS["Lena"]="$(json_val "id" "$RESP")"
info "  Model created: ${MODEL_IDS[Lena]}"
MODEL_COUNT=$((MODEL_COUNT + 1))

info "Creating model: Sofia (frau-dunkle-haare) ..."
RESP="$(upload_model "$USER_TOKEN" "Sofia" "$USER_ID" "female" "mesomorph" "168" "true" \
  "$PERSONS_DIR/frau-dunkle-haare.jpg" "$FULLBODY_DIR/frau-dunkle-haare-fullbody.png")"
MODEL_IDS["Sofia"]="$(json_val "id" "$RESP")"
info "  Model created: ${MODEL_IDS[Sofia]}"
MODEL_COUNT=$((MODEL_COUNT + 1))

info "Creating model: Clara (frau-rote-haare) ..."
RESP="$(upload_model "$USER_TOKEN" "Clara" "$USER_ID" "female" "mesomorph" "172" "true" \
  "$PERSONS_DIR/frau-rote-haare.jpg" "$FULLBODY_DIR/frau-rote-haare-fullbody.png")"
MODEL_IDS["Clara"]="$(json_val "id" "$RESP")"
info "  Model created: ${MODEL_IDS[Clara]}"
MODEL_COUNT=$((MODEL_COUNT + 1))

info "Creating model: Erik (mann-blond-bart) ..."
RESP="$(upload_model "$USER_TOKEN" "Erik" "$USER_ID" "male" "mesomorph" "183" "true" \
  "$PERSONS_DIR/mann-blond-bart.jpg" "$FULLBODY_DIR/mann-blond-bart-fullbody.png")"
MODEL_IDS["Erik"]="$(json_val "id" "$RESP")"
info "  Model created: ${MODEL_IDS[Erik]}"
MODEL_COUNT=$((MODEL_COUNT + 1))

info "Creating model: Max (mann-braune-haare) ..."
RESP="$(upload_model "$USER_TOKEN" "Max" "$USER_ID" "male" "mesomorph" "180" "true" \
  "$PERSONS_DIR/mann-braune-haare.jpg" "$FULLBODY_DIR/mann-braune-haare-fullbody.png")"
MODEL_IDS["Max"]="$(json_val "id" "$RESP")"
info "  Model created: ${MODEL_IDS[Max]}"
MODEL_COUNT=$((MODEL_COUNT + 1))

info "Creating model: Jonas (mann-dunkle-haare-brille) ..."
RESP="$(upload_model "$USER_TOKEN" "Jonas" "$USER_ID" "male" "ectomorph" "176" "true" \
  "$PERSONS_DIR/mann-dunkle-haare-brille.jpg" "$FULLBODY_DIR/mann-dunkle-haare-brille-fullbody.png")"
MODEL_IDS["Jonas"]="$(json_val "id" "$RESP")"
info "  Model created: ${MODEL_IDS[Jonas]}"
MODEL_COUNT=$((MODEL_COUNT + 1))

info "Creating model: Lukas (mann-schlank) ..."
RESP="$(upload_model "$USER_TOKEN" "Lukas" "$USER_ID" "male" "ectomorph" "178" "true" \
  "$PERSONS_DIR/mann-schlank.jpg" "$FULLBODY_DIR/mann-schlank-fullbody.jpeg")"
MODEL_IDS["Lukas"]="$(json_val "id" "$RESP")"
info "  Model created: ${MODEL_IDS[Lukas]}"
MODEL_COUNT=$((MODEL_COUNT + 1))

# ─── 5. Collections ──────────────────────────────────────────────────────────

info "Creating collection: Herren Business ..."
COLL1_RESP="$(api_check "create collection 1" POST "/api/collections/collections/records" "$USER_TOKEN" \
  "{\"name\":\"Herren Business\",\"owner\":\"$USER_ID\"}")"
COLL1_ID="$(json_val "id" "$COLL1_RESP")"
info "  Collection created: $COLL1_ID"

info "Creating collection: Casual Herren ..."
COLL2_RESP="$(api_check "create collection 2" POST "/api/collections/collections/records" "$USER_TOKEN" \
  "{\"name\":\"Casual Herren\",\"owner\":\"$USER_ID\"}")"
COLL2_ID="$(json_val "id" "$COLL2_RESP")"
info "  Collection created: $COLL2_ID"

info "Creating collection: Alle Kleidungsstücke ..."
COLL3_RESP="$(api_check "create collection 3" POST "/api/collections/collections/records" "$USER_TOKEN" \
  "{\"name\":\"Alle Kleidungsstücke\",\"owner\":\"$USER_ID\"}")"
COLL3_ID="$(json_val "id" "$COLL3_RESP")"
info "  Collection created: $COLL3_ID"

# ─── 6. Collection Items ────────────────────────────────────────────────────

# Herren Business: Sakko, Anzughose, Businesshemd, Oxford-Schuhe, Krawatte, Aktentasche
BUSINESS_ITEMS=(
  "dunkelblauer-sakko-mit-pattentaschen"
  "dunkelblaue-anzughose-mit-bundfalte"
  "dunkelblaues-businesshemd-mit-haifischkragen"
  "dunkelbraune-oxford-lederschuhe"
  "bordeauxrote-krawatte-mit-medaillonmuster"
  "braune-leder-aktentasche-mit-tragegriffen"
)

for item_desc in "${BUSINESS_ITEMS[@]}"; do
  info "Adding '$item_desc' to Herren Business ..."
  api_check "business item" POST "/api/collections/collection_items/records" "$USER_TOKEN" \
    "{\"collection_ref\":\"$COLL1_ID\",\"item\":\"${ITEM_IDS[$item_desc]}\"}" > /dev/null
done

# Casual Herren: Jeans, T-Shirt, Pullover, Chelsea-Boots, Gürtel, Rucksack
CASUAL_ITEMS=(
  "blaue-jeans-gerader-schnitt"
  "weisses-rundhals-t-shirt"
  "beiger-kaschmir-rundhalspullover"
  "dunkelbraune-wildleder-chelsea-boots"
  "brauner-geflochtener-guertel-mit-silberschnalle"
  "brauner-lederrucksack-mit-fronttasche"
)

for item_desc in "${CASUAL_ITEMS[@]}"; do
  info "Adding '$item_desc' to Casual Herren ..."
  api_check "casual item" POST "/api/collections/collection_items/records" "$USER_TOKEN" \
    "{\"collection_ref\":\"$COLL2_ID\",\"item\":\"${ITEM_IDS[$item_desc]}\"}" > /dev/null
done

# Alle Kleidungsstücke: every item
for item_desc in "${!ITEM_IDS[@]}"; do
  info "Adding '$item_desc' to Alle Kleidungsstücke ..."
  api_check "all item" POST "/api/collections/collection_items/records" "$USER_TOKEN" \
    "{\"collection_ref\":\"$COLL3_ID\",\"item\":\"${ITEM_IDS[$item_desc]}\"}" > /dev/null
done

# ─── 7. Collection Models ───────────────────────────────────────────────────

# Herren Business: Erik, Max, Jonas
for model_name in Erik Max Jonas; do
  info "Adding model '$model_name' to Herren Business ..."
  api_check "business model" POST "/api/collections/collection_models/records" "$USER_TOKEN" \
    "{\"collection_ref\":\"$COLL1_ID\",\"model\":\"${MODEL_IDS[$model_name]}\"}" > /dev/null
done

# Casual Herren: Erik, Max, Jonas
for model_name in Erik Max Jonas; do
  info "Adding model '$model_name' to Casual Herren ..."
  api_check "casual model" POST "/api/collections/collection_models/records" "$USER_TOKEN" \
    "{\"collection_ref\":\"$COLL2_ID\",\"model\":\"${MODEL_IDS[$model_name]}\"}" > /dev/null
done

# Alle Kleidungsstücke: Lukas
info "Adding model 'Lukas' to Alle Kleidungsstücke ..."
api_check "all model" POST "/api/collections/collection_models/records" "$USER_TOKEN" \
  "{\"collection_ref\":\"$COLL3_ID\",\"model\":\"${MODEL_IDS[Lukas]}\"}" > /dev/null


# ─── Summary ──────────────────────────────────────────────────────────────────

echo ""
echo "=== Seed complete ==="
echo ""
echo "Users:"
echo "  Superuser: $SUPERUSER_EMAIL / $SUPERUSER_PASS"
echo "  User:      $USER_EMAIL / $USER_PASS"
echo ""
echo "Items:  $ITEM_COUNT public items created (one per fixture image)"
echo "Models: $MODEL_COUNT public models created (one per person fixture)"
echo ""
echo "Collections:"
echo "  Herren Business:       $COLL1_ID (6 Items + 3 Models)"
echo "  Casual Herren:         $COLL2_ID (6 Items + 3 Models)"
echo "  Alle Kleidungsstücke:  $COLL3_ID ($ITEM_COUNT Items, 1 Model)"
