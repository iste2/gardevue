# Go Database & Records Reference (Server-Side)

## Database Access

Access the database via `app.DB()` which returns a `dbx.Builder`.

### Execute Raw SQL

```go
_, err := app.DB().NewQuery("UPDATE articles SET status = 'pending' WHERE status = ''").Execute()
```

### Parameter Binding

Use `{:paramName}` placeholders and `Bind()` to prevent SQL injection:

```go
type Post struct {
    Name    string `db:"name"`
    Created string `db:"created"`
}

posts := []Post{}
err := app.DB().
    NewQuery("SELECT name, created FROM posts WHERE created >= {:from} AND created <= {:to}").
    Bind(dbx.Params{
        "from": "2023-06-25 00:00:00.000Z",
        "to":   "2023-06-28 23:59:59.999Z",
    }).
    All(&posts)
```

### Query Execution Methods

- **`Execute()`** -- for non-data statements (DELETE, UPDATE, INSERT)
- **`One(&result)`** -- populate single row into struct with `db` tags
- **`All(&results)`** -- populate multiple rows into a slice

## Query Builder

### SELECT

```go
app.DB().Select("id", "title", "status").
    From("articles").
    AndSelect("count(*) as total").
    Distinct(true)
```

### WHERE

```go
.Where(dbx.NewExp("status = {:status}", dbx.Params{"status": "active"})).
.AndWhere(dbx.HashExp{"category": "news"}).
.OrWhere(dbx.NewExp("featured = true"))
```

### JOIN

```go
.InnerJoin("users", dbx.NewExp("users.id = articles.author")).
.LeftJoin("categories", dbx.NewExp("categories.id = articles.category")).
.RightJoin("tags", dbx.NewExp("tags.id = articles.tag")).
.Join("CROSS", "other", dbx.NewExp("other.id = articles.ref"))
```

### ORDER BY, GROUP BY, HAVING

```go
.OrderBy("created DESC").
.AndOrderBy("title ASC").
.GroupBy("category").
.AndGroupBy("status").
.Having(dbx.NewExp("count(*) > {:min}", dbx.Params{"min": 5}))
```

### LIMIT, OFFSET

```go
.Limit(10).
.Offset(20)
```

## Expression Helpers (`dbx`)

| Method | Description |
|--------|-------------|
| `dbx.NewExp(raw, optParams)` | Raw SQL fragment with optional parameters |
| `dbx.HashExp{"k": v}` | Map-based equality filtering |
| `dbx.Not(exp)` | Negation wrapper |
| `dbx.And(exps...)` | AND multiple expressions |
| `dbx.Or(exps...)` | OR multiple expressions |
| `dbx.In(col, values...)` | IN clause |
| `dbx.NotIn(col, values...)` | NOT IN clause |
| `dbx.Like(col, values...)` | LIKE with wildcard escaping |
| `dbx.NotLike(col, values...)` | NOT LIKE |
| `dbx.OrLike(col, values...)` | OR LIKE |
| `dbx.OrNotLike(col, values...)` | OR NOT LIKE |
| `dbx.Exists(exp)` | Subquery EXISTS |
| `dbx.NotExists(exp)` | Subquery NOT EXISTS |
| `dbx.Between(col, from, to)` | BETWEEN range |
| `dbx.NotBetween(col, from, to)` | NOT BETWEEN |

**Import:** `"github.com/pocketbase/dbx"`

## Record Operations

### Fetch Single Record

All return `nil` and `sql.ErrNoRows` if not found:

```go
record, err := app.FindRecordById("articles", "RECORD_ID")

record, err := app.FindFirstRecordByData("articles", "slug", "test")

record, err := app.FindFirstRecordByFilter(
    "articles",
    "status = 'public' && category = {:category}",
    dbx.Params{"category": "news"},
)
```

### Fetch Multiple Records

Return empty slices with `nil` error if no matches:

```go
records, err := app.FindRecordsByIds("articles", []string{"RECORD_ID1", "RECORD_ID2"})

totalPending, err := app.CountRecords("articles", dbx.HashExp{"status": "pending"})

records, err := app.FindAllRecords("articles",
    dbx.NewExp("LOWER(username) = {:username}", dbx.Params{"username": "John.Doe"}),
    dbx.HashExp{"status": "pending"},
)

// Full signature:
records, err := app.FindRecordsByFilter(
    "articles",                                      // collection
    "status = 'public' && category = {:category}",   // filter
    "-published",                                    // sort
    10,                                              // limit
    0,                                               // offset
    dbx.Params{"category": "news"},                  // params
)
```

### Auth Record Queries

```go
user, err := app.FindAuthRecordByEmail("users", "test@example.com")
user, err := app.FindAuthRecordByToken("YOUR_TOKEN", core.TokenTypeAuth)
```

### Custom Record Queries

```go
// Single record
record := &core.Record{}
err := app.RecordQuery("articles").
    AndWhere(dbx.HashExp{"status": "active"}).
    OrderBy("rank ASC").
    Limit(1).
    One(record)

// Multiple records
records := []*core.Record{}
err := app.RecordQuery("articles").
    AndWhere(dbx.HashExp{"status": "active"}).
    OrderBy("published DESC").
    Limit(10).
    All(&records)
```

### Create Records

```go
collection, err := app.FindCollectionByNameOrId("articles")
if err != nil {
    return err
}

record := core.NewRecord(collection)
record.Set("title", "Lorem ipsum")
record.Set("active", true)
record.Set("slug:autogenerate", "post-")  // auto-generate with prefix

// File handling
f1, _ := filesystem.NewFileFromPath("/local/path/to/file1.txt")
f2, _ := filesystem.NewFileFromBytes([]byte("test content"), "file2.txt")
f3, _ := filesystem.NewFileFromURL(context.Background(), "https://example.com/file3.pdf")
record.Set("documents", []*filesystem.File{f1, f2, f3})

err = app.Save(record)
// or app.SaveNoValidate(record) to skip validation
```

### Update Records

```go
record, err := app.FindRecordById("articles", "RECORD_ID")
if err != nil {
    return err
}

record.Set("title", "Updated title")
record.Set("documents-", []string{"old_file.txt"})               // delete files
record.Set("documents+", []*filesystem.File{newFile1, newFile2})  // append files

err = app.Save(record)
```

### Delete Records

```go
record, err := app.FindRecordById("articles", "RECORD_ID")
if err != nil {
    return err
}
err = app.Delete(record)
```

## Field Value Modifiers

| Modifier | Description | Example |
|----------|-------------|---------|
| `field+` | Append/add to existing value | `record.Set("tags+", []string{"new"})` |
| `+field` | Prepend to existing value | `record.Set("+tags", []string{"first"})` |
| `field-` | Remove/subtract from value | `record.Set("tags-", []string{"old"})` |
| `field:autogenerate` | Auto-generate with prefix | `record.Set("slug:autogenerate", "post-")` |

## Record Accessor Methods

```go
record.Get("field")                  // any
record.GetBool("field")              // bool
record.GetString("field")            // string
record.GetInt("field")               // int
record.GetFloat("field")             // float64
record.GetDateTime("field")          // types.DateTime
record.GetStringSlice("field")       // []string
record.GetUnsavedFiles("field")      // []*filesystem.File
record.UnmarshalJSONField("field", &result)  // deserialize JSON
record.ExpandedOne("relField")       // *core.Record (single)
record.ExpandedAll("relField")       // []*core.Record (multiple)
record.PublicExport()                // map[string]any
```

### Auth Record Methods

```go
record.IsSuperuser()                         // bool
record.Email() / record.SetEmail(email)      // string
record.Verified() / record.SetVerified(bool) // bool
record.TokenKey() / record.RefreshTokenKey() // string
record.ValidatePassword(password)            // bool
record.SetPassword(password)
record.SetRandomPassword()                   // 30-char cryptographic string
```

### Record State Methods

```go
record.Original()  // shallow copy with original DB state
record.Fresh()     // shallow copy with latest data, no expand/custom
record.Clone()     // complete copy with everything
```

### Field Visibility

```go
record.Hide("fieldName1", "fieldName2")
record.Unhide("fieldName1")
record.WithCustomData(true)  // required for custom fields in public serialization
```

## Expanding Relations

```go
// Single record
errs := app.ExpandRecord(record, []string{"author", "categories"}, nil)
record.ExpandedOne("author")
record.ExpandedAll("categories")

// Multiple records
errs := app.ExpandRecords(records, []string{"author", "categories"}, nil)
```

## Access Control

```go
info, _ := e.RequestInfo()
canAccess, err := e.App.CanAccessRecord(record, info, record.Collection().ViewRule)
if !canAccess {
    return e.ForbiddenError("", err)
}
```

## Token Generation

```go
token, err := record.NewAuthToken()                           // standard auth
token, err := record.NewVerificationToken()                   // email verification
token, err := record.NewPasswordResetToken()                  // password reset
token, err := record.NewEmailChangeToken(newEmail)            // email change
token, err := record.NewFileToken()                           // protected files
token, err := record.NewStaticAuthToken(optCustomDuration)    // nonrenewable
```

Validate: `record, err := app.FindAuthRecordByToken("TOKEN", core.TokenTypeAuth)`

## Transactions

Operations persist only if callback returns `nil`. **Always use `txApp`, not `app`!**

```go
titles := []string{"title1", "title2", "title3"}
collection, _ := app.FindCollectionByNameOrId("articles")

app.RunInTransaction(func(txApp core.App) error {
    for _, title := range titles {
        record := core.NewRecord(collection)
        record.Set("title", title)
        if err := txApp.Save(record); err != nil {
            return err
        }
    }
    return nil
})
```

**Warning:** Minimize slow operations (emails, external calls) within transactions.

## Collection Operations

```go
// Fetch
collection, err := app.FindCollectionByNameOrId("example")
allCollections, err := app.FindAllCollections()
authCollections, err := app.FindAllCollections(core.CollectionTypeAuth)

// Create
collection := core.NewBaseCollection("example")
collection.ViewRule = types.Pointer("@request.auth.id != ''")
collection.Fields.Add(&core.TextField{Name: "title", Required: true, Max: 100})
collection.Fields.Add(&core.RelationField{
    Name: "user", Required: true, MaxSelect: 1,
    CollectionId: usersCollection.Id, CascadeDelete: true,
})
collection.AddIndex("idx_user", true, "user", "")
err = app.Save(collection)

// Update
collection.Fields.Add(&core.EditorField{Name: "description", Required: true})
titleField := collection.Fields.GetByName("title").(*core.TextField)
titleField.Min = 10
err = app.Save(collection)

// Delete
err = app.Delete(collection)
```

## Record Proxy (Typed Access)

For typed access to record fields:

```go
type Article struct {
    core.BaseRecordProxy
}

func (a *Article) Title() string      { return a.GetString("title") }
func (a *Article) SetTitle(t string)  { a.Set("title", t) }

// Query with proxy
article := &Article{}
err := app.RecordQuery("articles").
    AndWhere(dbx.NewExp("LOWER(slug)={:slug}", dbx.Params{"slug": "example"})).
    Limit(1).
    One(article)

// Load existing record into proxy
record, _ := app.FindRecordById("articles", "RECORD_ID")
article := &Article{}
article.SetProxyRecord(record)

// Save triggers record validations and hooks
app.Save(article)
```
