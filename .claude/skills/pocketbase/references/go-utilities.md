# Go Utilities Reference (Server-Side)

## Sending Emails

Use `app.NewMailClient()` for email delivery. Depends on mail settings in **Dashboard > Settings > Mail settings** (sendmail or SMTP).

```go
import (
    "net/mail"
    "github.com/pocketbase/pocketbase/tools/mailer"
)

app.OnRecordCreateRequest("users").BindFunc(func(e *core.RecordRequestEvent) error {
    if err := e.Next(); err != nil {
        return err
    }

    message := &mailer.Message{
        From: mail.Address{
            Address: e.App.Settings().Meta.SenderAddress,
            Name:    e.App.Settings().Meta.SenderName,
        },
        To:      []mail.Address{{Address: e.Record.Email()}},
        Subject: "Welcome!",
        HTML:    "<h1>Welcome to our app!</h1>",
        // Also supports: Bcc, Cc, Attachments, Headers
    }

    return e.App.NewMailClient().Send(message)
})
```

### Override System Emails

Method 1: **Dashboard > Collections > Edit collection > Options**.

Method 2: Mailer hooks:

```go
app.OnMailerRecordPasswordResetSend("users").BindFunc(func(e *core.MailerRecordEvent) error {
    e.Message.Subject += " " + e.Record.GetString("name")
    return e.Next()
})
```

## HTML Template Rendering

Uses Go's `html/template` via `template.NewRegistry()` (thread-safe, caches templates).

```go
import "github.com/pocketbase/pocketbase/tools/template"

app.OnServe().BindFunc(func(se *core.ServeEvent) error {
    registry := template.NewRegistry()

    se.Router.GET("/hello/{name}", func(e *core.RequestEvent) error {
        name := e.Request.PathValue("name")
        html, err := registry.LoadFiles(
            "views/layout.html",
            "views/hello.html",
        ).Render(map[string]any{
            "name": name,
        })
        if err != nil {
            return e.NotFoundError("", err)
        }
        return e.HTML(http.StatusOK, html)
    })

    return se.Next()
})
```

### Template Syntax

- **Base templates:** `{{template "name" .}}` or `{{block "name" .}}default{{end}}`
- **Partials:** `{{define "name"}}content{{end}}`
- **Data:** `.` = data from `Render(data)`
- **Raw/unescaped:** `{{.content|raw}}`
- Auto-escaping (HTML, JS, CSS, URI) enabled by default

**views/layout.html:**
```html
<!DOCTYPE html>
<html>
<head><title>{{block "title" .}}Default{{end}}</title></head>
<body>
  {{block "body" .}}Default body{{end}}
</body>
</html>
```

**views/hello.html:**
```html
{{define "title"}}Hello{{end}}
{{define "body"}}<p>Hello from {{.name}}</p>{{end}}
```

## Console Commands

Register custom CLI commands using cobra:

```go
import "github.com/spf13/cobra"

app.RootCmd.AddCommand(&cobra.Command{
    Use: "hello",
    Run: func(cmd *cobra.Command, args []string) {
        log.Println("Hello world!")
    },
})
```

Run: `./myapp hello` or `go run main.go hello`

**Important:** Console commands run in separate processes, isolated from `serve`. Hooks and realtime events are not shared.

## Realtime Messaging

Send custom messages to connected realtime clients:

```go
import (
    "encoding/json"
    "github.com/pocketbase/pocketbase/tools/subscriptions"
    "golang.org/x/sync/errgroup"
)

func notify(app core.App, subscription string, data any) error {
    rawData, err := json.Marshal(data)
    if err != nil {
        return err
    }

    message := subscriptions.Message{
        Name: subscription,
        Data: rawData,
    }

    group := new(errgroup.Group)
    chunks := app.SubscriptionsBroker().ChunkedClients(300)

    for _, chunk := range chunks {
        group.Go(func() error {
            for _, client := range chunk {
                if !client.HasSubscription(subscription) {
                    continue
                }
                client.Send(message)
            }
            return nil
        })
    }

    return group.Wait()
}
```

**Broker methods:**
- `app.SubscriptionsBroker().Clients()` -- all connected clients (map by connection ID)
- `app.SubscriptionsBroker().ChunkedClients(size)` -- chunked for parallel processing
- `client.HasSubscription(topic)` -- check subscription
- `client.Send(message)` -- send message
- `client.Get(apis.RealtimeClientAuthKey)` -- get auth record

**Note:** A single user may have multiple active connections.

## Cron Jobs

Schedule periodic tasks:

```go
app.Cron().MustAdd("hello", "*/2 * * * *", func() {
    log.Println("Hello!")
})

app.Cron().Remove("hello")  // remove by id
```

**`app.Cron().MustAdd(id, cronExpr, handler)`:**
- `id` -- unique identifier (panics if cron expression invalid)
- `cronExpr` -- 5-field cron: `minute hour day-of-month month day-of-week`
- `handler` -- `func()` executed at each interval

Supports: numeric lists (`1,2,3`), steps (`*/2`), ranges (`1-5`), macros (`@daily`, `@hourly`).

Jobs viewable in **Dashboard > Settings > Crons**. System jobs use `__pb*__` prefix -- don't modify.

## Logging

`app.Logger()` returns a standard `slog.Logger` writing to the database. Viewable in **Dashboard > Logs**. Batched: flushed every 3 seconds, at 200 entries, or before termination.

```go
app.Logger().Debug("Debug message")
app.Logger().Info("Info message", "key", "value", "id", 123)
app.Logger().Warn("Warning", "context", someStruct)
app.Logger().Error("Error", "error", err)

// Logger with injected attributes
l := app.Logger().With("module", "payments")
l.Info("Payment processed")  // always includes {"module": "payments"}

// Logger with grouped attributes
l := app.Logger().WithGroup("request")
l.Info("Received", "method", "GET")  // {"request": {"method": "GET"}}
```

### Query Logs Programmatically

```go
logs := []*core.Log{}
err := app.LogQuery().
    AndWhere(dbx.In("level", -4, 0)).
    AndWhere(dbx.NewExp("json_extract(data, '$.type') = 'request'")).
    OrderBy("created DESC").
    Limit(100).
    All(&logs)
```

### Intercept Log Writes

```go
app.OnModelCreate(core.LogsTableName).BindFunc(func(e *core.ModelEvent) error {
    l := e.Model.(*core.Log)
    fmt.Println(l.Level, l.Message, l.Data)
    return e.Next()
})
```

## Filesystem Operations

Access via `app.NewFilesystem()`. Works with local and S3 storage.

```go
fsys, err := app.NewFilesystem()
if err != nil {
    return err
}
defer fsys.Close()

// Read file
r, err := fsys.GetReader(key)
if err != nil {
    return err
}
defer r.Close()

// List files
files, err := fsys.List(prefix)

// Upload
fsys.Upload(content, key)
fsys.UploadFile(file, key)

// Delete
fsys.Delete(key)
```

**File key pattern:** `collectionId/recordId/filename`

Use `record.BaseFilesPath()` to get the record's storage prefix.

### File Factory Methods

```go
f, _ := filesystem.NewFileFromPath("/local/path/to/file.txt")
f, _ := filesystem.NewFileFromBytes([]byte("content"), "filename.txt")
f, _ := filesystem.NewFileFromURL(context.Background(), "https://example.com/file.pdf")
f, _ := filesystem.NewFileFromMultipart(multipartHeader)
```

**Important:** Always call `Close()` on filesystem instances and file readers.

## Security Helpers

```go
import "github.com/pocketbase/pocketbase/tools/security"

// Random strings
secret := security.RandomString(10)                         // e.g. "a35Vdb10Z4"
pin := security.RandomStringWithAlphabet(5, "1234567890")   // e.g. "33215"

// Constant-time comparison
isEqual := security.Equal(hash1, hash2)

// AES encryption (key must be 32 chars)
const key = "CgjRtA0NYSln1KCSTIEnM6LgvVbAn7cc"
encrypted, err := security.Encrypt([]byte("test"), key)
decrypted := security.Decrypt(encrypted, key)  // []byte("test")
```

## In-Memory App Store

Concurrent-safe application memory store (cache, config flags):

```go
app.Store().Set("example", 123)
v := app.Store().Get("example").(int)  // 123

v := app.Store().GetOrSet("singleton", func() any {
    // called only once unless key is removed
    return expensiveInit()
})

// WARNING: Don't modify keys prefixed with "pb*" or call RemoveAll()/Reset()
```
