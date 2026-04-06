# Collections & Fields Reference

## Collection Types

### Base Collection
Default type for storing application data (articles, products, posts). Backed by a SQLite table.

### View Collection
Read-only type populated from SQL `SELECT` statements for aggregations and custom queries:

```sql
SELECT posts.id, posts.name, count(comments.id) as totalComments
FROM posts
LEFT JOIN comments on comments.postId = posts.id
GROUP BY posts.id
```

View collections do not receive realtime events since they lack create/update/delete operations.

### Auth Collection
Contains everything from Base collections plus special authentication fields:
- `email`, `emailVisibility`, `verified`, `password`, `tokenKey`

These system fields cannot be renamed or deleted but are configurable. Multiple Auth collections can coexist (`users`, `managers`, `staffs`, `members`, `clients`) with separate endpoints and independent configurations.

## Field Types

All fields except `JSONField` are **non-nullable** with zero-defaults (empty string for text, `0` for numbers, `false` for bool).

### BoolField
Stores `false` (default) or `true`.

### NumberField
Stores numeric/float64 values.

**Modifiers:**
- `fieldName+` -- adds to existing value
- `fieldName-` -- subtracts from existing value

### TextField
Stores string values. Supports `min`, `max`, `pattern`, `required` options.

**Modifier:** `fieldName:autogenerate` -- generates value from `AutogeneratePattern` option.

### EmailField
Stores email addresses.

### URLField
Stores URL string values.

### EditorField
Stores HTML formatted text.

### DateField
Stores datetime strings in format: `Y-m-d H:i:s.uZ` (e.g., `"2024-11-10 18:45:27.123Z"`).

Dates compare as strings; filtering requires full datetime format:
```
created >= '2024-11-19 00:00:00.000Z' && created <= '2024-11-19 23:59:59.999Z'
```

### AutodateField
Like DateField but auto-set on record create/update. Used for `created` and `updated` system fields.

### SelectField
Stores single or multiple predefined string values.

- Single select (`MaxSelect <= 1`): `""` or `"optionA"`
- Multiple select (`MaxSelect >= 2`): `[]` or `["optionA", "optionB"]`

**Modifiers:** `fieldName+` (append), `+fieldName` (prepend), `fieldName-` (remove).

### FileField
Manages record files stored on disk or S3. Supports `maxSelect`, `maxSize`, `mimeTypes`.

- Single file (`MaxSelect <= 1`): `""` or `"file1_Ab24ZjL.png"`
- Multiple files (`MaxSelect >= 2`): `[]` or `["file1_Ab24ZjL.png", "file2.txt"]`

**Modifiers:** `fieldName+` (append), `+fieldName` (prepend), `fieldName-` (delete by filename).

### RelationField
Stores record references. Supports `collectionId`, `maxSelect`, `cascadeDelete`.

- Single relation (`MaxSelect <= 1`): `""` or `"RECORD_ID"`
- Multiple relations (`MaxSelect >= 2`): `[]` or `["RECORD_ID1", "RECORD_ID2"]`

**Modifiers:** `fieldName+` (append), `+fieldName` (prepend), `fieldName-` (remove).

### JSONField
Stores any serialized JSON value, including `null` (default). This is the **only nullable** field type.

### GeoPointField
Stores geographic coordinates as JSON:
```json
{"lon": 12.34, "lat": 56.78}
```
Default: `{"lon": 0, "lat": 0}` (Null Island).

## API Rules and Filters

Each collection has five rules: `listRule`, `viewRule`, `createRule`, `updateRule`, `deleteRule`. Auth collections have an additional `options.manageRule`.

### Rule States

| State | Description | HTTP Result |
|-------|------------|-------------|
| `null` (locked) | Superusers only (default) | 403 |
| `""` (empty string) | Accessible to everyone including guests | 200 |
| Non-empty string | Accessible only to users matching the filter | 200/400/404 |

### Filter Syntax

Format: `OPERAND OPERATOR OPERAND`

**Operators:**
- Comparison: `=`, `!=`, `>`, `>=`, `<`, `<=`
- String: `~` (contains), `!~` (not contains)
- Array (any-of with `?` prefix): `?=`, `?!=`, `?>`, `?>=`, `?<`, `?<=`, `?~`, `?!~`
- Logical: `&&` (AND), `||` (OR), parentheses for grouping

### Available Filter Fields

**Collection schema fields** (including nested relations):
```
someRelField.status != "pending"
```

**@request fields:**
- `@request.context` -- `default`, `oauth2`, `otp`, `password`, `realtime`, `protectedFile`
- `@request.method` -- HTTP verb
- `@request.headers.*` -- normalized lowercase with underscores
- `@request.query.*` -- URL parameters
- `@request.auth.*` -- authenticated user model
- `@request.body.*` -- submitted parameters

**@collection fields:** Target other non-related collections sharing common values.

### DateTime Macros
`@now`, `@second`, `@minute`, `@hour`, `@weekday`, `@day`, `@month`, `@year`, `@yesterday`, `@tomorrow`, `@todayStart`, `@todayEnd`, `@monthStart`, `@monthEnd`, `@yearStart`, `@yearEnd`

### Field Modifiers
- `:isset` -- checks if `@request.*` field was submitted
- `:changed` -- checks if `@request.body.*` field was submitted and changed
- `:length` -- counts array items (file, select, relation fields)
- `:each` -- applies conditions to all array items
- `:lower` -- case-insensitive string comparisons

### Functions
- `geoDistance(lonA, latA, lonB, latB)` -- Haversine distance in kilometers
- `strftime(format, [time-value, modifiers...])` -- date formatting per SQLite specs

### Example Rules

```
# Only registered users
@request.auth.id != ""

# Registered users viewing active or pending records
@request.auth.id != "" && (status = "active" || status = "pending")

# Access where user is in allowed_users relation
@request.auth.id != "" && allowed_users.id ?= @request.auth.id

# Anyone viewing records titled with 'Lorem'
title ~ "Lorem%"

# Role-based + ownership
@request.auth.id != "" && (@request.auth.role = "staff" || author = @request.auth.id)
```

## Access Control Patterns

- **Role (Group):** Attach role select fields with options like "employee" or "staff"
- **Relation (Ownership):** Use relation fields to create author-based rules
- **Managed:** Special "Manage" API rule allowing one user to manage another's data
- **Mixed:** Combine rules using parentheses and `&&` / `||`
