# Go Migrations Reference

## Overview

PocketBase includes a built-in migration system for versioning database structure. Go migrations are regular Go functions in a `migrations` package.

## Setup

### Step 0: Register the Migrate Command

In `main.go`, import and register `migratecmd`:

```go
package main

import (
    "log"
    "github.com/pocketbase/pocketbase"
    "github.com/pocketbase/pocketbase/plugins/migratecmd"
    "github.com/pocketbase/pocketbase/tools/osutils"

    _ "yourpackage/migrations"  // Step 2: blank import to load migrations
)

func main() {
    app := pocketbase.New()

    migratecmd.MustRegister(app, app.RootCmd, migratecmd.Config{
        Automigrate: osutils.IsProbablyGoRun(),  // auto-generate during development
    })

    if err := app.Start(); err != nil {
        log.Fatal(err)
    }
}
```

### Step 1: Create New Migration

```bash
go run . migrate create "your_new_migration"
```

Generates a blank migration file in the migrations directory:

```go
package migrations

import (
    "github.com/pocketbase/pocketbase/core"
    m "github.com/pocketbase/pocketbase/migrations"
)

func init() {
    m.Register(func(app core.App) error {
        // upgrade logic
        return nil
    }, func(app core.App) error {
        // downgrade logic (optional, can be nil)
        return nil
    })
}
```

### Step 2: Load Migrations

Add a blank import in `main.go`:
```go
import _ "yourpackage/migrations"
```

### Step 3: Run Migrations

Unapplied migrations execute automatically on server startup. Or manually:

```bash
go run . migrate up                    # apply all pending
go run . migrate down [number]         # revert last N migrations
go run . migrate collections           # snapshot all collections
go run . migrate history-sync          # clean migration history
```

## Automigrate

When `Automigrate: true`, Dashboard/API changes to collections auto-generate migration files. Uses `osutils.IsProbablyGoRun()` to enable only during development.

## Collections Snapshot

```bash
go run . migrate collections
```

Generates a snapshot of all current collections. By default preserves existing collections. Change the `ImportCollectionsByMarshaledJSON` argument to `true` to delete missing collections.

## Examples

### Raw SQL Execution

```go
func init() {
    m.Register(func(app core.App) error {
        _, err := app.DB().NewQuery("UPDATE articles SET status = 'pending' WHERE status = ''").Execute()
        return err
    }, nil)
}
```

### Application Settings

```go
func init() {
    m.Register(func(app core.App) error {
        settings := app.Settings()
        settings.Meta.AppName = "test"
        settings.Meta.AppURL = "https://example.com"
        settings.Logs.MaxDays = 2
        settings.Logs.LogAuthId = true
        settings.Logs.LogIP = false
        return app.Save(settings)
    }, nil)
}
```

### Create Superuser (with revert)

```go
func init() {
    m.Register(func(app core.App) error {
        superusers, err := app.FindCollectionByNameOrId(core.CollectionNameSuperusers)
        if err != nil {
            return err
        }
        record := core.NewRecord(superusers)
        record.Set("email", "test@example.com")
        record.Set("password", "1234567890")
        return app.Save(record)
    }, func(app core.App) error {
        record, _ := app.FindAuthRecordByEmail(core.CollectionNameSuperusers, "test@example.com")
        if record == nil {
            return nil
        }
        return app.Delete(record)
    })
}
```

### Create Auth Collection (with revert)

```go
package migrations

import (
    "github.com/pocketbase/pocketbase/core"
    "github.com/pocketbase/pocketbase/tools/types"
    m "github.com/pocketbase/pocketbase/migrations"
)

func init() {
    m.Register(func(app core.App) error {
        collection := core.NewAuthCollection("clients")

        collection.ListRule = types.Pointer("id = @request.auth.id")
        collection.ViewRule = types.Pointer("id = @request.auth.id")

        collection.Fields.Add(
            &core.TextField{
                Name:     "company",
                Required: true,
                Max:      100,
            },
            &core.URLField{
                Name:        "website",
                Presentable: true,
            },
        )

        collection.PasswordAuth.Enabled = false
        collection.OTP.Enabled = true

        collection.AddIndex("idx_clients_company", false, "company", "")

        return app.Save(collection)
    }, func(app core.App) error {
        collection, err := app.FindCollectionByNameOrId("clients")
        if err != nil {
            return err
        }
        return app.Delete(collection)
    })
}
```

### Create Base Collection with Relations

```go
func init() {
    m.Register(func(app core.App) error {
        usersCollection, err := app.FindCollectionByNameOrId("users")
        if err != nil {
            return err
        }

        collection := core.NewBaseCollection("articles")

        collection.ListRule = types.Pointer("")  // public
        collection.ViewRule = types.Pointer("")   // public
        collection.CreateRule = types.Pointer("@request.auth.id != ''")
        collection.UpdateRule = types.Pointer("author = @request.auth.id")
        collection.DeleteRule = types.Pointer("author = @request.auth.id")

        collection.Fields.Add(
            &core.TextField{Name: "title", Required: true, Max: 200},
            &core.EditorField{Name: "content", Required: true},
            &core.SelectField{
                Name:     "status",
                Required: true,
                Values:   []string{"draft", "published", "archived"},
            },
            &core.RelationField{
                Name:          "author",
                Required:      true,
                MaxSelect:     1,
                CollectionId:  usersCollection.Id,
                CascadeDelete: true,
            },
            &core.FileField{
                Name:      "coverImage",
                MaxSelect: 1,
                MaxSize:   5242880,
                MimeTypes: []string{"image/jpeg", "image/png", "image/webp"},
            },
            &core.AutodateField{Name: "created", OnCreate: true},
            &core.AutodateField{Name: "updated", OnCreate: true, OnUpdate: true},
        )

        collection.AddIndex("idx_articles_status", false, "status", "")
        collection.AddIndex("idx_articles_author", false, "author", "")

        return app.Save(collection)
    }, func(app core.App) error {
        collection, err := app.FindCollectionByNameOrId("articles")
        if err != nil {
            return err
        }
        return app.Delete(collection)
    })
}
```

### Modify Existing Collection

```go
func init() {
    m.Register(func(app core.App) error {
        collection, err := app.FindCollectionByNameOrId("articles")
        if err != nil {
            return err
        }

        // Add field
        collection.Fields.Add(&core.TextField{Name: "subtitle", Max: 200})

        // Modify field
        titleField := collection.Fields.GetByName("title").(*core.TextField)
        titleField.Max = 300

        // Add index
        collection.AddIndex("idx_articles_title", false, "title", "")

        // Update rule
        collection.UpdateRule = types.Pointer(
            "author = @request.auth.id || @request.auth.role = 'admin'",
        )

        return app.Save(collection)
    }, nil)
}
```

### Seed Data

```go
func init() {
    m.Register(func(app core.App) error {
        collection, err := app.FindCollectionByNameOrId("categories")
        if err != nil {
            return err
        }
        categories := []string{"Technology", "Science", "Health", "Sports"}
        for _, name := range categories {
            record := core.NewRecord(collection)
            record.Set("name", name)
            if err := app.Save(record); err != nil {
                return err
            }
        }
        return nil
    }, nil)
}
```

## Important Notes

- Both callbacks receive a **transactional** app instance -- all operations atomic
- The down/revert callback is **optional** (pass `nil`)
- Migrations execute in alphabetical order by filename
- Applied migration filenames stored in `_migrations` table
- **Use `app` (the callback parameter), not the global `app`** -- it's already transactional
- Rules use `types.Pointer("...")` for nullable `*string` values; `nil` = locked (no API access)
