set shell := ["bash", "-cu"]

export PATH := env("HOME") / "go/bin:" + env("PATH")

# Default: list all recipes
default:
    @just --list

# --- Variables ---
BINARY_NAME := "pocketbase-server"
GO_MODULE := "pocketbase-template"
PB_PORT := env("PB_PORT", "8090")
FE_PORT := env("FE_PORT", "5173")
MA_PORT := env("MA_PORT", "4111")

# =====================
# Frontend (React/Vite)
# =====================

# Start frontend dev server
fe-dev:
    cd frontend && VITE_POCKETBASE_URL="http://127.0.0.1:{{PB_PORT}}" bun run dev -- --port {{FE_PORT}}

# Build frontend for production
fe-build:
    cd frontend && bun run build

# Lint frontend code
fe-lint:
    cd frontend && bun run lint

# Format frontend code
fe-format:
    cd frontend && bun run format

# Typecheck frontend
fe-typecheck:
    cd frontend && bun run typecheck

# Run frontend tests (watch mode)
fe-test:
    cd frontend && bun run test

# Run frontend tests (single run)
fe-test-run:
    cd frontend && bun run test:run

# Preview frontend production build
fe-preview:
    cd frontend && bun run preview -- --port {{FE_PORT}}

# =====================
# Mastra (AI Agents)
# =====================

# Start Mastra dev server (Studio)
ma-dev:
    cd mastra && bun run dev -- --port {{MA_PORT}}

# Build Mastra for production
ma-build:
    cd mastra && bun run build

# Lint Mastra code
ma-lint:
    cd mastra && bun run lint

# Format Mastra code
ma-format:
    cd mastra && bun run format

# Typecheck Mastra
ma-typecheck:
    cd mastra && bun run typecheck

# Run Mastra tests (watch mode)
ma-test:
    cd mastra && bun run test

# Run Mastra tests (single run)
ma-test-run:
    cd mastra && bun run test:run

# =====================
# Backend (PocketBase/Go)
# =====================

# Build PocketBase binary
pb-build:
    cd pocketbase && go build -o {{BINARY_NAME}} .

# Start PocketBase server
pb-run:
    cd pocketbase && go run . serve --http="127.0.0.1:{{PB_PORT}}"

# Run backend tests
pb-test:
    cd pocketbase && go test ./...

# Run backend tests (verbose)
pb-test-verbose:
    cd pocketbase && go test -v ./...

# Run backend tests with coverage
pb-test-coverage:
    cd pocketbase && go test -coverprofile=coverage.out ./...
    cd pocketbase && go tool cover -html=coverage.out -o coverage.html
    @echo "Coverage report: pocketbase/coverage.html"

# Lint backend code
pb-lint:
    cd pocketbase && golangci-lint run

# Lint backend with auto-fix
pb-lint-fix:
    cd pocketbase && golangci-lint run --fix

# Format backend code
pb-format:
    cd pocketbase && goimports -w -local {{GO_MODULE}} .

# Run all backend checks (format, lint, test)
pb-check:
    #!/usr/bin/env bash
    set -euo pipefail
    cd pocketbase
    echo "==> Checking formatting..."
    test -z "$(goimports -l -local {{GO_MODULE}} .)" || { echo "Files need formatting. Run 'just pb-format'"; goimports -l -local {{GO_MODULE}} .; exit 1; }
    echo "==> Running linter..."
    golangci-lint run
    echo "==> Running tests..."
    go test ./...
    echo "==> All checks passed!"

# Install backend dev tools
pb-install-tools:
    go install golang.org/x/tools/cmd/goimports@latest
    @echo "goimports installed."
    @echo "Install golangci-lint: https://golangci-lint.run/welcome/install/"

# List available seed scripts
pb-seeds:
    @ls -1 pocketbase/seeds/*.sh 2>/dev/null | grep -v '/_' | sed 's|pocketbase/seeds/||;s|\.sh$||' | sort

# Reset database and run a seed script
pb-seed name:
    #!/usr/bin/env bash
    set -euo pipefail
    SEED_FILE="pocketbase/seeds/{{name}}.sh"
    if [[ ! -f "$SEED_FILE" ]]; then
      echo "ERROR: Seed '$SEED_FILE' not found." >&2
      echo "Available seeds:" >&2
      ls -1 pocketbase/seeds/*.sh 2>/dev/null | grep -v '/_' | sed 's|pocketbase/seeds/||;s|\.sh$||;s|^|  |' >&2
      exit 1
    fi
    echo "── Stopping PocketBase on port {{PB_PORT}} (if running) ..."
    PB_PIDS="$(lsof -ti :{{PB_PORT}} 2>/dev/null || true)"
    if [[ -n "$PB_PIDS" ]]; then
      echo "$PB_PIDS" | xargs kill 2>/dev/null || true
      sleep 2
      PB_PIDS="$(lsof -ti :{{PB_PORT}} 2>/dev/null || true)"
      [[ -n "$PB_PIDS" ]] && echo "$PB_PIDS" | xargs kill -9 2>/dev/null || true
      sleep 1
    fi
    echo "── Removing pocketbase/pb_data/ ..."
    rm -rf pocketbase/pb_data
    echo "── Starting PocketBase ..."
    export PB_URL="http://127.0.0.1:{{PB_PORT}}"
    cd pocketbase && go run . serve --http="127.0.0.1:{{PB_PORT}}" > /tmp/pocketbase-seed.log 2>&1 &
    PB_PID=$!
    echo "  PID: $PB_PID (log: /tmp/pocketbase-seed.log)"
    echo "── Waiting for PocketBase to become healthy ..."
    for i in $(seq 1 30); do
      curl -sf "http://127.0.0.1:{{PB_PORT}}/api/health" > /dev/null 2>&1 && break
      sleep 1
    done
    if ! curl -sf "http://127.0.0.1:{{PB_PORT}}/api/health" > /dev/null 2>&1; then
      echo "ERROR: PocketBase not healthy after 30s. Last log lines:" >&2
      tail -20 /tmp/pocketbase-seed.log >&2
      exit 1
    fi
    echo "── PocketBase is healthy"
    echo "── Running seed: {{name}} ..."
    bash "$SEED_FILE"
    echo ""
    echo "=== PocketBase running (PID $PB_PID) with seed '{{name}}' ==="

# Clean backend build artifacts
pb-clean:
    rm -f pocketbase/{{BINARY_NAME}} pocketbase/coverage.out pocketbase/coverage.html

# =====================
# Full Stack
# =====================

# Start PocketBase with seed, Mastra and frontend dev server
dev name="default":
    #!/usr/bin/env bash
    set -euo pipefail
    just pb-seed {{name}}
    echo "── Starting Mastra dev server ..."
    cd mastra && bun run dev -- --port {{MA_PORT}} > /tmp/mastra-dev.log 2>&1 &
    MA_PID=$!
    echo "  Mastra PID: $MA_PID (log: /tmp/mastra-dev.log)"
    echo "── Starting frontend dev server ..."
    cd frontend && VITE_POCKETBASE_URL="http://127.0.0.1:{{PB_PORT}}" bun run dev -- --port {{FE_PORT}}

# Run all checks (frontend + mastra + backend)
check: fe-lint fe-typecheck fe-test-run ma-lint ma-typecheck ma-test-run pb-check

# Run all tests
test: fe-test-run ma-test-run pb-test

# Clean all build artifacts
clean: pb-clean
