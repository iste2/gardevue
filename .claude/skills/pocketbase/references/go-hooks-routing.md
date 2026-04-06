# Go Hooks & Routing Reference (Server-Side)

## Overview

PocketBase provides a comprehensive hook system and router built on Go's `net/http.ServeMux`. All custom logic is registered in `main.go` via event hooks before calling `app.Start()`.

## Key Concepts

- **All hooks** follow `func(e *EventType) error` signature and must call `e.Next()` to proceed
- **Three registration methods:** `Bind(handler)` (with Id/Priority), `BindFunc(func)` (convenience), `Trigger()` (manual)
- **Deadlock prevention:** Always access `e.App` inside hooks, not parent scope `app`
- **Route registration** happens inside `app.OnServe().BindFunc()`

## Event Hooks

### App Hooks

```go
app.OnBootstrap().BindFunc(func(e *core.BootstrapEvent) error {
    // don't access DB before e.Next() here
    if err := e.Next(); err != nil {
        return err
    }
    // app is now fully initialized
    return nil
})

app.OnServe().BindFunc(func(se *core.ServeEvent) error {
    // register routes and middleware here
    return se.Next()
})

app.OnTerminate().BindFunc(func(e *core.TerminateEvent) error {
    // cleanup logic
    return e.Next()
})

app.OnSettingsReload().BindFunc(func(e *core.SettingsReloadEvent) error {
    return e.Next()
})

app.OnBackupCreate().BindFunc(func(e *core.BackupEvent) error {
    return e.Next()
})
```

### Record Model Hooks

Lower-level hooks triggered from all sources (API, programmatic, etc.) -- no request context available:

```go
// Enrich records for responses
app.OnRecordEnrich("articles").BindFunc(func(e *core.RecordEnrichEvent) error {
    if e.RequestInfo.Auth == nil ||
        (!e.RequestInfo.Auth.IsSuperuser() &&
         e.RequestInfo.Auth.GetString("role") != "staff") {
        e.Record.Hide("someStaffOnlyField")
    }
    return e.Next()
})

// Custom validation
app.OnRecordValidate("articles").BindFunc(func(e *core.RecordEvent) error {
    if e.Record.GetString("title") == "" {
        return e.BadRequestError("Title is required", nil)
    }
    return e.Next()
})

// Create lifecycle
app.OnRecordCreate("articles").BindFunc(func(e *core.RecordEvent) error { return e.Next() })
app.OnRecordCreateExecute("articles").BindFunc(func(e *core.RecordEvent) error { return e.Next() })
app.OnRecordAfterCreateSuccess("articles").BindFunc(func(e *core.RecordEvent) error { return e.Next() })
app.OnRecordAfterCreateError("articles").BindFunc(func(e *core.RecordErrorEvent) error { return e.Next() })

// Update lifecycle
app.OnRecordUpdate("articles").BindFunc(func(e *core.RecordEvent) error { return e.Next() })
app.OnRecordAfterUpdateSuccess("articles").BindFunc(func(e *core.RecordEvent) error { return e.Next() })

// Delete lifecycle
app.OnRecordDelete("articles").BindFunc(func(e *core.RecordEvent) error { return e.Next() })
app.OnRecordAfterDeleteSuccess("articles").BindFunc(func(e *core.RecordEvent) error { return e.Next() })
```

### Record Request Hooks

Triggered only on API requests -- have full request context:

```go
app.OnRecordCreateRequest("articles").BindFunc(func(e *core.RecordRequestEvent) error {
    if e.HasSuperuserAuth() {
        return e.Next()
    }
    e.Record.Set("status", "pending")
    return e.Next()
})

app.OnRecordUpdateRequest("articles").BindFunc(func(e *core.RecordRequestEvent) error {
    if e.HasSuperuserAuth() {
        return e.Next()
    }
    e.Record.Set("status", "pending")
    return e.Next()
})

app.OnRecordDeleteRequest("articles").BindFunc(func(e *core.RecordRequestEvent) error { return e.Next() })
app.OnRecordsListRequest("articles").BindFunc(func(e *core.RecordsListRequestEvent) error { return e.Next() })
app.OnRecordViewRequest("articles").BindFunc(func(e *core.RecordRequestEvent) error { return e.Next() })
```

### Auth Request Hooks

```go
app.OnRecordAuthRequest().BindFunc(func(e *core.RecordAuthRequestEvent) error { return e.Next() })
app.OnRecordAuthRefreshRequest().BindFunc(func(e *core.RecordAuthRefreshRequestEvent) error { return e.Next() })
app.OnRecordAuthWithPasswordRequest().BindFunc(func(e *core.RecordAuthWithPasswordRequestEvent) error { return e.Next() })
app.OnRecordAuthWithOAuth2Request().BindFunc(func(e *core.RecordAuthWithOAuth2RequestEvent) error { return e.Next() })
```

### Mailer Hooks

```go
app.OnMailerSend().BindFunc(func(e *core.MailerEvent) error { return e.Next() })

app.OnMailerRecordPasswordResetSend("users").BindFunc(func(e *core.MailerRecordEvent) error {
    e.Message.Subject += " " + e.Record.GetString("name")
    return e.Next()
})

app.OnMailerRecordVerificationSend().BindFunc(func(e *core.MailerRecordEvent) error { return e.Next() })
app.OnMailerRecordEmailChangeSend().BindFunc(func(e *core.MailerRecordEvent) error { return e.Next() })
app.OnMailerRecordOTPSend().BindFunc(func(e *core.MailerRecordEvent) error { return e.Next() })
app.OnMailerRecordAuthAlertSend().BindFunc(func(e *core.MailerRecordEvent) error { return e.Next() })
```

### Realtime Hooks

```go
app.OnRealtimeConnectRequest().BindFunc(func(e *core.RealtimeConnectRequestEvent) error { return e.Next() })
app.OnRealtimeSubscribeRequest().BindFunc(func(e *core.RealtimeSubscribeRequestEvent) error { return e.Next() })
app.OnRealtimeMessageSend().BindFunc(func(e *core.RealtimeMessageEvent) error { return e.Next() })
```

## Custom Routes

All routes are registered inside `app.OnServe()`:

```go
app.OnServe().BindFunc(func(se *core.ServeEvent) error {
    // GET route
    se.Router.GET("/api/myapp/hello/{name}", func(e *core.RequestEvent) error {
        name := e.Request.PathValue("name")
        return e.JSON(http.StatusOK, map[string]string{"message": "Hello " + name})
    })

    // POST route with middleware
    se.Router.POST("/api/myapp/settings", func(e *core.RequestEvent) error {
        return e.JSON(http.StatusOK, map[string]bool{"success": true})
    }).Bind(apis.RequireAuth())

    return se.Next()
})
```

### Route Methods

```go
se.Router.GET(path, action)
se.Router.POST(path, action)
se.Router.PUT(path, action)
se.Router.PATCH(path, action)
se.Router.DELETE(path, action)
se.Router.Any(pattern, action)    // any HTTP method
```

### Route Groups

```go
g := se.Router.Group("/api/myapp")
g.Bind(apis.RequireAuth())
g.GET("", listAction)
g.GET("/{id}", viewAction)
g.POST("", createAction)

// nested groups
sub := g.Group("/admin")
sub.Bind(apis.RequireSuperuserAuth())
sub.GET("/stats", statsAction)
```

### Path Parameters

Follow Go `net/http.ServeMux` conventions:
- `{paramName}` -- single path segment
- `{paramName...}` -- remaining path
- `{$}` -- exact match with trailing slash

### Request Handling

```go
se.Router.POST("/api/myapp/example", func(e *core.RequestEvent) error {
    // Path params
    id := e.Request.PathValue("id")

    // Query params
    search := e.Request.URL.Query().Get("search")
    arr := e.Request.URL.Query()["search"]  // array values

    // Headers
    token := e.Request.Header.Get("Authorization")

    // Auth state
    authRecord := e.Auth           // *core.Record or nil
    isGuest := e.Auth == nil
    isSuperuser := e.HasSuperuserAuth()

    // Request info (parsed)
    info, _ := e.RequestInfo()

    // Bind request body to struct
    data := struct {
        Title  string `json:"title" form:"title"`
        Active bool   `json:"active" form:"active"`
    }{}
    if err := e.BindBody(&data); err != nil {
        return e.BadRequestError("Failed to read request data", err)
    }

    // Uploaded files
    files, err := e.FindUploadedFiles("document")

    // Client IP
    ip := e.RealIP()

    // Request store (per-request key-value)
    e.Set("someKey", 123)
    val := e.Get("someKey").(int)

    return e.JSON(http.StatusOK, map[string]bool{"success": true})
})
```

### Response Methods

```go
e.JSON(http.StatusOK, map[string]any{"name": "John"})
e.String(http.StatusOK, "Lorem ipsum...")
e.HTML(http.StatusOK, "<h1>Hello!</h1>")
e.Redirect(http.StatusTemporaryRedirect, "https://example.com")
e.NoContent(http.StatusNoContent)
e.FileFS(os.DirFS("..."), "example.txt")
e.Stream(http.StatusOK, "application/octet-stream", reader)
e.Blob(http.StatusOK, "application/octet-stream", []byte{...})

// Set response headers
e.Response.Header().Set("X-Custom", "value")
```

## Middleware

### Global Middleware

```go
app.OnServe().BindFunc(func(se *core.ServeEvent) error {
    se.Router.BindFunc(func(e *core.RequestEvent) error {
        if e.Request.Header.Get("X-API-Key") == "" {
            return e.BadRequestError("API key missing!", nil)
        }
        return e.Next()
    })
    return se.Next()
})
```

### Route-Specific Middleware

```go
se.Router.GET("/hello", func(e *core.RequestEvent) error {
    return e.String(http.StatusOK, "Hello!")
}).BindFunc(func(e *core.RequestEvent) error {
    log.Println("route middleware")
    return e.Next()
})
```

### Named Middleware (removable)

```go
se.Router.GET("/hello", action).Bind(&hook.Handler[*core.RequestEvent]{
    Id:       "myMiddleware",
    Priority: -1,  // lower = earlier
    Func: func(e *core.RequestEvent) error {
        return e.Next()
    },
})

// Remove middleware by Id
se.Router.GET("/other", action).Unbind("myMiddleware")
```

### Built-in Middleware

```go
apis.RequireGuestOnly()                          // unauthenticated only
apis.RequireAuth(optCollectionNames...)           // any authenticated user
apis.RequireSuperuserAuth()                      // superusers only
apis.RequireSuperuserOrOwnerAuth(ownerIdParam)   // superuser or record owner
apis.BodyLimit(limitBytes)                       // request body size limit
apis.Gzip()                                      // gzip compression
apis.SkipSuccessActivityLog()                    // skip success logging
```

## Error Responses

Inside request handlers:
```go
return e.Error(500, "something went wrong", validationErrors)
return e.BadRequestError(optMessage, optData)       // 400
return e.UnauthorizedError(optMessage, optData)     // 401
return e.ForbiddenError(optMessage, optData)        // 403
return e.NotFoundError(optMessage, optData)         // 404
return e.TooManyRequestsError(optMessage, optData)  // 429
return e.InternalServerError(optMessage, optData)   // 500
```

Outside request handlers:
```go
return apis.NewBadRequestError(optMessage, optData)
return apis.NewForbiddenError(optMessage, optData)
return apis.NewNotFoundError(optMessage, optData)
```

## Helpers

### Serve Static Files

```go
se.Router.GET("/{path...}", apis.Static(os.DirFS("/path/to/public"), false))
```

### Auth Response

```go
se.Router.POST("/phone-login", func(e *core.RequestEvent) error {
    data := struct {
        Phone    string `json:"phone" form:"phone"`
        Password string `json:"password" form:"password"`
    }{}
    if err := e.BindBody(&data); err != nil {
        return e.BadRequestError("Failed to read request data", err)
    }
    record, err := e.App.FindFirstRecordByData("users", "phone", data.Phone)
    if err != nil || !record.ValidatePassword(data.Password) {
        return e.BadRequestError("Invalid credentials", err)
    }
    return apis.RecordAuthResponse(e, record, "phone", nil)
})
```

### Enrich Records

```go
se.Router.GET("/custom-articles", func(e *core.RequestEvent) error {
    records, err := e.App.FindRecordsByFilter("article", "status = 'active'", "-created", 40, 0)
    if err != nil {
        return e.NotFoundError("No articles", err)
    }
    if err := apis.EnrichRecords(e, records, "categories"); err != nil {
        return err
    }
    return e.JSON(http.StatusOK, records)
})
```

### Wrap Standard Go HTTP Handlers

```go
apis.WrapStdHandler(handler)       // wraps http.Handler
apis.WrapStdMiddleware(middleware)  // wraps middleware func
```
