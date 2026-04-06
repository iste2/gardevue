Initialisiere die Entwicklungsumgebung nach dem Klonen des Repos. Prüfe alle Abhängigkeiten, installiere fehlende Tools und richte alles ein.

Gehe die folgenden Schritte der Reihe nach durch. Für jedes Tool: prüfe ob es installiert ist, melde den Status, und installiere es falls nötig. Frage den User vor globalen Installationen um Bestätigung.

## 1. System-Tools prüfen

### just (Task Runner)
- Prüfen: `just --version`
- Installieren: Siehe https://github.com/casey/just#installation
  - Linux: `curl --proto '=https' --tlsv1.2 -sSf https://just.systems/install.sh | bash -s -- --to ~/bin` (oder über den Paketmanager)
  - macOS: `brew install just`

### Go (≥ 1.24.0)
- Prüfen: `go version` — Version muss ≥ 1.24.0 sein
- Installieren: Siehe https://golang.org/doc/install

### Bun (Frontend Runtime & Package Manager)
- Prüfen: `bun --version`
- Installieren: `curl -fsSL https://bun.sh/install | bash`

### curl
- Prüfen: `curl --version`
- Ist normalerweise vorinstalliert. Falls nicht: `sudo apt install curl` (Linux)

### lsof
- Prüfen: `which lsof`
- Falls nicht vorhanden: `sudo apt install lsof` (Linux). Auf macOS vorinstalliert.
- Hinweis: Wird für `just pb-seed` benötigt (Port-Cleanup)

## 2. Go Dev-Tools

### goimports
- Prüfen: `which goimports`
- Installieren: `go install golang.org/x/tools/cmd/goimports@latest`
- Alternativ: `just pb-install-tools`

### golangci-lint
- Prüfen: `golangci-lint --version`
- Installieren: `curl -sSfL https://raw.githubusercontent.com/golangci/golangci-lint/master/install.sh | sh -s -- -b $(go env GOPATH)/bin`

## 3. Git Hooks

### lefthook
- Prüfen: `lefthook --version`
- Installieren:
  - Linux: `curl -1sLf 'https://dl.cloudsmith.io/public/evilmartians/lefthook/setup.deb.sh' | sudo -E bash && sudo apt install lefthook`
  - macOS: `brew install lefthook`
- Nach Installation: `lefthook install` ausführen, um die Git-Hooks zu aktivieren

## 4. Frontend-Abhängigkeiten installieren

```bash
cd frontend && bun install
```

## 5. E2E-Tools

### playwright-cli
- Prüfen: `which playwright-cli`
- Installieren: `bun install -g @playwright/cli`
- Browser installieren: `playwright-cli install`

## 6. Verifizierung

Führe folgende Checks durch, um sicherzustellen, dass alles funktioniert:

```bash
just --list
```

```bash
cd pocketbase && go build -o /dev/null .
```

```bash
cd frontend && bun run typecheck
```

## 7. Zusammenfassung

Gib am Ende eine Übersichtstabelle aus mit allen Tools und ihrem Status:

| Tool | Status | Version |
|------|--------|---------|
| just | ✅/❌ | ... |
| go | ✅/❌ | ... |
| bun | ✅/❌ | ... |
| curl | ✅/❌ | ... |
| lsof | ✅/❌ | ... |
| goimports | ✅/❌ | ... |
| golangci-lint | ✅/❌ | ... |
| lefthook | ✅/❌ | ... |
| Frontend deps | ✅/❌ | - |
| playwright-cli | ✅/❌ | ... |
