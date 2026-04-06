# Go Testing Reference

## Overview

PocketBase provides test mocks and stubs via the `github.com/pocketbase/pocketbase/tests` package for integration testing of custom routes, hooks, and business logic.

## Setup

### Step 1: Prepare Test Data

1. Run the app with a custom `test_pb_data` directory
2. Use the Dashboard to create test collections and records
3. Optionally commit `test_pb_data/` to version control

### Step 2: Extract Hook Binding

Separate hook registration into a testable function:

```go
// main.go
package main

import (
    "log"
    "net/http"

    "github.com/pocketbase/pocketbase"
    "github.com/pocketbase/pocketbase/apis"
    "github.com/pocketbase/pocketbase/core"
)

func bindAppHooks(app core.App) {
    app.OnServe().BindFunc(func(se *core.ServeEvent) error {
        se.Router.GET("/my/hello", func(e *core.RequestEvent) error {
            return e.JSON(http.StatusOK, "Hello world!")
        }).Bind(apis.RequireSuperuserAuth())

        return se.Next()
    })
}

func main() {
    app := pocketbase.New()
    bindAppHooks(app)
    if err := app.Start(); err != nil {
        log.Fatal(err)
    }
}
```

### Step 3: Write Tests

```go
// main_test.go
package main

import (
    "net/http"
    "testing"

    "github.com/pocketbase/pocketbase/core"
    "github.com/pocketbase/pocketbase/tests"
)

const testDataDir = "./test_pb_data"

// Helper to generate auth tokens for test users
func generateToken(collectionNameOrId string, email string) (string, error) {
    app, err := tests.NewTestApp(testDataDir)
    if err != nil {
        return "", err
    }
    defer app.Cleanup()

    record, err := app.FindAuthRecordByEmail(collectionNameOrId, email)
    if err != nil {
        return "", err
    }

    return record.NewAuthToken()
}

func TestHelloEndpoint(t *testing.T) {
    // Generate tokens for different user types
    recordToken, err := generateToken("users", "test@example.com")
    if err != nil {
        t.Fatal(err)
    }

    superuserToken, err := generateToken(core.CollectionNameSuperusers, "test@example.com")
    if err != nil {
        t.Fatal(err)
    }

    // Factory function for test app instances
    setupTestApp := func(t testing.TB) *tests.TestApp {
        testApp, err := tests.NewTestApp(testDataDir)
        if err != nil {
            t.Fatal(err)
        }
        bindAppHooks(testApp)
        return testApp
    }

    // Define test scenarios
    scenarios := []tests.ApiScenario{
        {
            Name:            "wrong HTTP method",
            Method:          http.MethodPost,
            URL:             "/my/hello",
            ExpectedStatus:  405,
            ExpectedContent: []string{`"data":{}`},
            TestAppFactory:  setupTestApp,
        },
        {
            Name:            "guest access (no auth)",
            Method:          http.MethodGet,
            URL:             "/my/hello",
            ExpectedStatus:  401,
            ExpectedContent: []string{`"data":{}`},
            TestAppFactory:  setupTestApp,
        },
        {
            Name:   "regular user access",
            Method: http.MethodGet,
            URL:    "/my/hello",
            Headers: map[string]string{
                "Authorization": recordToken,
            },
            ExpectedStatus:  401,
            ExpectedContent: []string{`"data":{}`},
            TestAppFactory:  setupTestApp,
        },
        {
            Name:   "superuser access",
            Method: http.MethodGet,
            URL:    "/my/hello",
            Headers: map[string]string{
                "Authorization": superuserToken,
            },
            ExpectedStatus:  200,
            ExpectedContent: []string{"Hello world!"},
            TestAppFactory:  setupTestApp,
        },
    }

    // Run all scenarios
    for _, scenario := range scenarios {
        scenario.Test(t)
    }
}
```

## `tests.ApiScenario` Fields

| Field | Type | Description |
|-------|------|-------------|
| `Name` | `string` | Scenario description |
| `Method` | `string` | HTTP method (`http.MethodGet`, etc.) |
| `URL` | `string` | Endpoint path |
| `Headers` | `map[string]string` | Request headers (including auth tokens) |
| `Body` | `io.Reader` | Request body |
| `ExpectedStatus` | `int` | Expected HTTP response code |
| `ExpectedContent` | `[]string` | Strings that must appear in response |
| `NotExpectedContent` | `[]string` | Strings that must NOT appear |
| `ExpectedEvents` | `map[string]int` | Expected hook event counts |
| `TestAppFactory` | `func(t testing.TB) *tests.TestApp` | App factory function |
| `BeforeTestFunc` | `func(t testing.TB, app *tests.TestApp, e *core.ServeEvent)` | Pre-test setup |
| `AfterTestFunc` | `func(t testing.TB, app *tests.TestApp, res *http.Response)` | Post-test assertions |

## Key APIs

```go
// Create test app from test data directory
testApp, err := tests.NewTestApp(testDataDir)
defer testApp.Cleanup()  // always cleanup

// Generate auth token for testing
record, err := testApp.FindAuthRecordByEmail("users", "test@example.com")
token, err := record.NewAuthToken()

// Run a single API scenario
scenario.Test(t)
```

## Tips

- Keep `test_pb_data/` as a fixture directory with predictable test data
- Use `defer app.Cleanup()` to ensure test data is restored after each test
- The `TestAppFactory` function is called for each scenario, providing a fresh app
- Use `BeforeTestFunc` for additional setup (creating records, configuring state)
- Use `AfterTestFunc` for verifying side effects (database state, file creation)
- Test tokens are generated separately because `NewTestApp` creates a fresh instance each time
