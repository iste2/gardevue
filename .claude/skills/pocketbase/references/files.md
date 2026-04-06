# File Handling Reference

## Overview

PocketBase provides built-in file management through `file` fields on collections. Files are stored with sanitized original names plus random suffixes (e.g., `test_52iwbgds7l.png`).

**Default max file size:** ~5MB per field (adjustable per field configuration).

## Upload Files

### Via JS SDK (Client-Side)

```javascript
const record = await pb.collection('example').create({
  title: 'Hello world!',
  documents: [
    new File(['content 1...'], 'file1.txt'),
    new File(['content 2...'], 'file2.txt'),
  ]
});
```

### Via FormData (Client-Side)

```javascript
const formData = new FormData();
formData.append('title', 'Hello world!');
formData.append('documents', fileInput.files[0]);
const record = await pb.collection('example').create(formData);
```

## Append Files

Use the `+` suffix to add files without replacing:

```javascript
await pb.collection('example').update('RECORD_ID', {
  'documents+': [new File(['new content'], 'new_file.txt')],
});
```

## Delete Files

**All files:** Set field to empty value:
```javascript
await pb.collection('example').update('RECORD_ID', { documents: [] });
```

**Individual files:** Use the `-` suffix:
```javascript
await pb.collection('example').update('RECORD_ID', {
  'documents-': ["file1_abc123.pdf"],
});
```

## File Access URLs

**Format:**
```
http://127.0.0.1:8090/api/files/COLLECTION_ID_OR_NAME/RECORD_ID/FILENAME
```

### Thumbnail Generation

Requires `Thumb sizes` configured on the file field. Append `?thumb=WxH`:

| Format | Description |
|--------|-------------|
| `WxH` | Center crop |
| `WxHt` | Top crop |
| `WxHb` | Bottom crop |
| `WxHf` | Fit (aspect ratio preserved) |

### Force Download

Append `?download=1` to force browser download.

## Protected Files

Marked "Protected" fields require auth + file token. Only requests satisfying the **View API rule** can access.

```javascript
const fileToken = await pb.files.getToken();
const url = pb.files.getURL(record, record.document, { token: fileToken });
```

## Server-Side File Operations (Go)

### File Factory Methods

```go
import "github.com/pocketbase/pocketbase/tools/filesystem"

f, _ := filesystem.NewFileFromPath("/local/path/to/file.txt")
f, _ := filesystem.NewFileFromBytes([]byte("content"), "filename.txt")
f, _ := filesystem.NewFileFromURL(context.Background(), "https://example.com/file.pdf")
f, _ := filesystem.NewFileFromMultipart(multipartHeader)
```

### Assign Files to Records

```go
collection, _ := app.FindCollectionByNameOrId("articles")
record := core.NewRecord(collection)

// Set files (single *filesystem.File or []*filesystem.File)
record.Set("documents", []*filesystem.File{f1, f2, f3})

// Old files are automatically deleted on successful Save
err := app.Save(record)
```

### Append/Delete Files on Existing Records

```go
record, _ := app.FindRecordById("articles", "RECORD_ID")

// Append new files
f1, _ := filesystem.NewFileFromPath("/path/to/new_file.txt")
record.Set("documents+", []*filesystem.File{f1})

// Delete specific files by name
record.Set("documents-", "example_52iWbGinWd.txt")

// Reset file field (delete all)
record.Set("documents", nil)

err := app.Save(record)
```

### Extract Files from Requests

```go
se.Router.POST("/api/myapp/upload", func(e *core.RequestEvent) error {
    files, err := e.FindUploadedFiles("document")
    if err != nil {
        return e.BadRequestError("No files uploaded", err)
    }
    // or raw multipart:
    mf, mh, err := e.Request.FormFile("document")
    return e.JSON(http.StatusOK, map[string]int{"uploaded": len(files)})
})
```

### Direct Filesystem Access

```go
fsys, err := app.NewFilesystem()
if err != nil {
    return err
}
defer fsys.Close()  // ALWAYS close!

// Read file (key = collectionId/recordId/filename)
avatarKey := record.BaseFilesPath() + "/" + record.GetString("avatar")
r, err := fsys.GetReader(avatarKey)
if err != nil {
    return err
}
defer r.Close()

// List files
files, err := fsys.List("prefix/")

// Upload raw content
fsys.Upload(content, "key")
fsys.UploadFile(file, "key")

// Delete
fsys.Delete("key")
```

**Important:** Always call `Close()` on filesystem instances and file readers to prevent resource leaks.

## Storage Configuration

- **Default:** Local filesystem (`pb_data/storage` directory)
- **Alternative:** S3-compatible external storage (AWS S3, MinIO, Wasabi, etc.)
- Configure via **Dashboard > Settings > Files storage**
