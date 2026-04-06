# Seeds

Seed-Skripte befüllen eine frische PocketBase-Instanz mit Testdaten. Jedes Skript beschreibt ein Szenario (z.B. "basic", "demo", "e2e").

## Seeds ausführen

```bash
# Verfügbare Seeds auflisten
just pb-seeds

# Seed ausführen (resettet die DB vorher automatisch)
just pb-seed basic
```

Der `pb-seed`-Befehl:

1. Stoppt eine evtl. laufende PocketBase-Instanz
2. Löscht `pb_data/` (kompletter Reset)
3. Startet PocketBase neu im Hintergrund
4. Wartet auf den Health-Check
5. Führt das Seed-Skript aus
6. PocketBase läuft danach weiter auf `http://127.0.0.1:8090`

## Neues Seed-Skript erstellen

1. Kopiere `basic.sh` als Vorlage
2. Benenne die Kopie nach dem Szenario (z.B. `demo.sh`)
3. Passe die Daten an

Jedes Seed-Skript muss:

- `_helpers.sh` einbinden: `source "$(dirname "$0")/_helpers.sh"`
- Einen Superuser anlegen: `setup_superuser "email" "password"`
- Danach per API weitere Daten erstellen

### Minimalbeispiel

```bash
#!/usr/bin/env bash
source "$(dirname "$0")/_helpers.sh"

setup_superuser "admin@test.local" "testpass123456"

api_check "create user" POST "/api/collections/users/records" "$AUTH_TOKEN" \
  '{"email":"user@test.local","password":"test123","passwordConfirm":"test123","name":"Test","verified":true}'

echo "=== Seed complete ==="
```

## Helper-Funktionen (`_helpers.sh`)

| Funktion | Beschreibung |
|---|---|
| `info "msg"` | Gibt eine Info-Nachricht aus |
| `fail "msg"` | Gibt Fehlermeldung aus und bricht ab (exit 1) |
| `json_val "key" "$json"` | Extrahiert einen String-Wert aus JSON (ohne jq) |
| `api METHOD /path [token] [body]` | curl-Wrapper, gibt Body + HTTP-Status zurück |
| `api_check "label" METHOD /path [token] [body]` | Wie `api`, bricht bei Nicht-2xx ab |
| `setup_superuser "email" "pass"` | Erstellt Superuser per CLI, authentifiziert per API, setzt `AUTH_TOKEN` |

### Variablen

| Variable | Beschreibung |
|---|---|
| `PB_URL` | PocketBase-URL (default: `http://127.0.0.1:8090`) |
| `AUTH_TOKEN` | Wird von `setup_superuser` gesetzt, wird von `api`/`api_check` genutzt |
| `PB_DIR` | Absoluter Pfad zum `pocketbase/`-Verzeichnis |
| `SEED_DIR` | Absoluter Pfad zum `pocketbase/seeds/`-Verzeichnis |

## Konventionen

- Dateiname = Seed-Name (ohne `.sh`): `demo.sh` → `just pb-seed demo`
- Dateien mit `_`-Prefix (z.B. `_helpers.sh`) sind keine eigenständigen Seeds
- Credentials nur für lokale Entwicklung/Tests verwenden
- Am Ende des Skripts eine Zusammenfassung der erstellten Daten ausgeben
