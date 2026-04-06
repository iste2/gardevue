#!/usr/bin/env bash
# public-fixtures — Erstellt alle Fixture-Bilder als öffentliche Items und Models.
#
# Erstellt:
#   Superuser:  admin@test.local / testpass123456
#   User:       showcase@test.local / testpass123
#   27 öffentliche Items (eines pro Fixture-Bild)
#   6 öffentliche Models (eines pro Person-Fixture)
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

# ─── 4. Upload person fixtures as public models ─────────────────────────────

PERSONS_DIR="$FIXTURES_DIR/persons"
FULLBODY_DIR="$FIXTURES_DIR/persons-fullbody"
MODEL_COUNT=0

info "Creating model: Lena (frau-blond-laechelnd) ..."
RESP="$(upload_model "$USER_TOKEN" "Lena" "$USER_ID" "female" "mesomorph" "170" "true" \
  "$PERSONS_DIR/frau-blond-laechelnd.jpg" "$FULLBODY_DIR/frau-blond-laechelnd-fullbody.png")"
info "  Model created: $(json_val "id" "$RESP")"
MODEL_COUNT=$((MODEL_COUNT + 1))

info "Creating model: Sofia (frau-dunkle-haare) ..."
RESP="$(upload_model "$USER_TOKEN" "Sofia" "$USER_ID" "female" "mesomorph" "168" "true" \
  "$PERSONS_DIR/frau-dunkle-haare.jpg" "$FULLBODY_DIR/frau-dunkle-haare-fullbody.png")"
info "  Model created: $(json_val "id" "$RESP")"
MODEL_COUNT=$((MODEL_COUNT + 1))

info "Creating model: Clara (frau-rote-haare) ..."
RESP="$(upload_model "$USER_TOKEN" "Clara" "$USER_ID" "female" "mesomorph" "172" "true" \
  "$PERSONS_DIR/frau-rote-haare.jpg" "$FULLBODY_DIR/frau-rote-haare-fullbody.png")"
info "  Model created: $(json_val "id" "$RESP")"
MODEL_COUNT=$((MODEL_COUNT + 1))

info "Creating model: Erik (mann-blond-bart) ..."
RESP="$(upload_model "$USER_TOKEN" "Erik" "$USER_ID" "male" "mesomorph" "183" "true" \
  "$PERSONS_DIR/mann-blond-bart.jpg" "$FULLBODY_DIR/mann-blond-bart-fullbody.png")"
info "  Model created: $(json_val "id" "$RESP")"
MODEL_COUNT=$((MODEL_COUNT + 1))

info "Creating model: Max (mann-braune-haare) ..."
RESP="$(upload_model "$USER_TOKEN" "Max" "$USER_ID" "male" "mesomorph" "180" "true" \
  "$PERSONS_DIR/mann-braune-haare.jpg" "$FULLBODY_DIR/mann-braune-haare-fullbody.png")"
info "  Model created: $(json_val "id" "$RESP")"
MODEL_COUNT=$((MODEL_COUNT + 1))

info "Creating model: Jonas (mann-dunkle-haare-brille) ..."
RESP="$(upload_model "$USER_TOKEN" "Jonas" "$USER_ID" "male" "ectomorph" "176" "true" \
  "$PERSONS_DIR/mann-dunkle-haare-brille.jpg" "$FULLBODY_DIR/mann-dunkle-haare-brille-fullbody.png")"
info "  Model created: $(json_val "id" "$RESP")"
MODEL_COUNT=$((MODEL_COUNT + 1))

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
