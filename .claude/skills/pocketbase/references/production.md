# Production Deployment Reference

## Minimal Deployment

PocketBase is a single binary with no external dependencies.

### 1. Directory Structure

```
myapp/
  pb_migrations/    # JS migration files
  pb_hooks/         # Server-side JS extensions
  pocketbase        # executable
```

### 2. Upload

```bash
rsync -avz -e ssh /local/path/to/myapp root@YOUR_SERVER_IP:/root/pb
```

### 3. Start

```bash
ssh root@YOUR_SERVER_IP
/root/pb/pocketbase serve yourdomain.com
```

Root allows binding to ports 80/443. Non-root: use `setcap`, `authbind`, `iptables`, or `sysctl`.

### 4. Create Superuser

```bash
/root/pb/pocketbase superuser create EMAIL PASS
```

## Systemd Service

Create `/lib/systemd/system/pocketbase.service`:

```ini
[Unit]
Description = pocketbase

[Service]
Type = simple
User = root
Group = root
LimitNOFILE = 4096
Restart = always
RestartSec = 5s
StandardOutput = append:/root/pb/std.log
StandardError = append:/root/pb/std.log
WorkingDirectory = /root/pb
ExecStart = /root/pb/pocketbase serve yourdomain.com

[Install]
WantedBy = multi-user.target
```

```bash
systemctl enable pocketbase.service
systemctl start pocketbase
```

## Reverse Proxy

Configure "User IP proxy headers" in PocketBase settings for proper client IP logging.

### NGINX

```nginx
server {
    listen 80;
    server_name example.com;
    client_max_body_size 10M;

    location / {
        proxy_set_header Connection '';
        proxy_http_version 1.1;
        proxy_read_timeout 360s;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_pass http://127.0.0.1:8090;
    }
}
```

### Caddy

```
example.com {
    request_body {
        max_size 10MB
    }
    reverse_proxy 127.0.0.1:8090 {
        transport http {
            read_timeout 360s
        }
    }
}
```

## Docker

```dockerfile
FROM alpine:latest
ARG PB_VERSION=0.36.5

RUN apk add --no-cache unzip ca-certificates

ADD https://github.com/pocketbase/pocketbase/releases/download/v${PB_VERSION}/pocketbase_${PB_VERSION}_linux_amd64.zip /tmp/pb.zip
RUN unzip /tmp/pb.zip -d /pb/

EXPOSE 8080
CMD ["/pb/pocketbase", "serve", "--http=0.0.0.0:8080"]
```

Mount `/pb/pb_data` volume for data persistence.

## Backup and Restore

### Simple

Stop application, copy/replace `pb_data/` directory.

### Built-in (v0.16+)

Via **Dashboard > Settings > Backups**:
- Full snapshot as ZIP of `pb_data`
- Local or S3-compatible storage
- App enters read-only mode during backup
- Large datasets (2GB+): use `sqlite3 .backup` + `rsync`

## Recommended Production Settings

### 1. SMTP Mail Server

Default `sendmail` is unsuitable for production. Configure via **Dashboard > Settings > Mail settings**.

Recommended providers: MailerSend, Brevo, SendGrid, Mailgun, AWS SES.

### 2. MFA for Superusers

Enable OTP requirement for `_superusers` collection. Generate OTP manually:

```bash
./pocketbase superuser otp yoursuperuser@example.com
```

### 3. Rate Limiter

Enable via **Dashboard > Settings > Application** (v0.23.0+). External reverse proxy rate limiting also available.

## Optional Enhancements

### Increase Open File Descriptors

For concurrent realtime connections:

```bash
ulimit -n 4096
```

Or set `LimitNOFILE=4096` in systemd service.

### GOMEMLIMIT

For memory-constrained environments:

```bash
GOMEMLIMIT=512MiB
```

Soft limit instructing GC to run more aggressively.

### Settings Encryption

Encrypt stored application settings (SMTP passwords, S3 credentials):

```bash
export PB_ENCRYPTION_KEY="UTDkUeY7wn2kZ5Qi7GIcqOpnvnwFjvvg"  # 32 random chars
pocketbase serve --encryptionEnv=PB_ENCRYPTION_KEY
```

## Important Notes

- PocketBase is pre-v1.0.0 and not yet recommended for production-critical applications without willingness to handle manual migrations
- The embedded SQLite database is well-suited for most use cases but may not scale for extremely high write concurrency
- PocketBase handles its own TLS when no reverse proxy is used (pass domain to `serve`)
- Realtime connections require proper proxy timeout configuration (`proxy_read_timeout 360s`)
