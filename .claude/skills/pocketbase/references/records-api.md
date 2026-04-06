# Records API Reference (Client-Side)

## List/Search Records

**Endpoint:** `GET /api/collections/{collectionIdOrName}/records`

**Parameters:**

| Parameter | Description |
|-----------|-------------|
| `page` | Pagination offset (default: 1) |
| `perPage` | Records per page (default: 30) |
| `sort` | Field ordering: `-` (DESC) or `+` (ASC), e.g., `?sort=-created,id` |
| `filter` | Expression-based filtering |
| `expand` | Auto-expand relations up to 6 levels deep |
| `fields` | Comma-separated field selection |
| `skipTotal` | Skip total count calculation for performance |

```javascript
// Paginated list with filter
const resultList = await pb.collection('posts').getList(1, 50, {
  filter: 'created >= "2022-01-01 00:00:00" && someField1 != someField2',
});

// Full list (auto-paginated) with sort
const records = await pb.collection('posts').getFullList({
  sort: '-created',
});

// First matching item with relation expansion
const record = await pb.collection('posts').getFirstListItem('someField="test"', {
  expand: 'relField1,relField2.subRelField',
});
```

## View Record

**Endpoint:** `GET /api/collections/{collectionIdOrName}/records/{recordId}`

```javascript
const record = await pb.collection('posts').getOne('RECORD_ID', {
  expand: 'author,tags',
  fields: 'id,title,expand.author.name',
});
```

## Create Record

**Endpoint:** `POST /api/collections/{collectionIdOrName}/records`

```javascript
const record = await pb.collection('demo').create({
  title: 'Lorem ipsum',
  // id: 'custom15charID'  // optional 15-char custom ID
});
```

Auth records additionally accept `password` and `passwordConfirm`.

## Update Record

**Endpoint:** `PATCH /api/collections/{collectionIdOrName}/records/{recordId}`

```javascript
const record = await pb.collection('demo').update('RECORD_ID', {
  title: 'Updated title',
});
```

Auth-specific update parameters:
- `oldPassword` -- required when changing password (unless superuser)
- `password` -- new password
- `passwordConfirm` -- password confirmation

## Delete Record

**Endpoint:** `DELETE /api/collections/{collectionIdOrName}/records/{recordId}`

```javascript
await pb.collection('demo').delete('RECORD_ID');
// Returns 204 on success
```

## Batch Operations

**Endpoint:** `POST /api/batch`

Execute multiple create/update/upsert/delete operations in a single transaction:

```javascript
const batch = pb.createBatch();
batch.collection('example1').create({ /* data */ });
batch.collection('example2').update('RECORD_ID', { /* data */ });
batch.collection('example3').delete('RECORD_ID');
batch.collection('example4').upsert({ /* data */ });
const result = await batch.send();
```

## Expanding Relations

Use `expand` parameter to load related records without additional requests.

- **Dot notation** for nested expansion up to 6 levels: `expand: "user,post.tags"`
- Only records the client can view (satisfying the View API Rule) expand
- **Back-relations** use `referencingCollection_via_relField` notation

```javascript
const record = await pb.collection('posts').getOne('RECORD_ID', {
  expand: 'author,categories,comments_via_post',
});

// Access expanded data
console.log(record.expand.author);
console.log(record.expand.categories);
console.log(record.expand.comments_via_post);
```

**Back-relation constraints:**
- Default to multiple relations (unless a UNIQUE index exists on the relation field)
- Limited to 1000 records maximum

## Relation Modifiers

When creating or updating records with relation fields:

```javascript
// Set relations
await pb.collection('posts').create({
  tags: ['TAG_ID1', 'TAG_ID2'],
});

// Append relations
await pb.collection('posts').update('RECORD_ID', {
  'tags+': ['TAG_ID3'],        // append
  '+categories': 'CAT_ID1',   // prepend
});

// Remove relations
await pb.collection('posts').update('RECORD_ID', {
  'tags-': ['TAG_ID1'],
});
```

## Field Selection

The `fields` parameter supports comma-separated field selection with modifiers:

```
?fields=*,expand.relField.name
?fields=*,description:excerpt(200,true)
```

- `*` -- all fields at current depth
- `:excerpt(maxLength, withEllipsis?)` -- short plain text excerpt

## Filter Syntax

See [collections.md](collections.md) for full filter syntax documentation.

**Quick examples:**
```
filter: 'status = "active"'
filter: 'created >= "2024-01-01 00:00:00.000Z"'
filter: 'title ~ "Lorem%"'
filter: 'tags.name ?= "javascript"'
filter: '@request.auth.id != "" && author = @request.auth.id'
```

## Realtime Subscriptions

Subscribe to record changes in real-time:

```javascript
// Subscribe to all changes in collection
pb.collection('posts').subscribe('*', (e) => {
  console.log(e.action); // "create", "update", "delete"
  console.log(e.record);
});

// Subscribe to specific record
pb.collection('posts').subscribe('RECORD_ID', (e) => {
  console.log(e.action);
  console.log(e.record);
});

// Unsubscribe
pb.collection('posts').unsubscribe('*');
pb.collection('posts').unsubscribe(); // all subscriptions
```

## Response Codes

| Code | Meaning |
|------|---------|
| 200 | Successful operation |
| 204 | Successful delete |
| 400 | Validation or request error |
| 401 | Missing or invalid auth token |
| 403 | Permission denied |
| 404 | Resource not found |
| 429 | Rate limit exceeded |
