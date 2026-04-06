# Authentication Reference

PocketBase uses stateless JWT authentication. Clients send `Authorization: YOUR_AUTH_TOKEN` header with each request. There is no session and no logout endpoint -- clients clear tokens locally via `pb.authStore.clear()`.

Superusers (`_superusers`) bypass collection API rules and do not support OAuth2.

## Authentication Methods

### Password Authentication

Requires enabling **Identity/Password** on auth collections. Default identity field is email, but any unique field works (e.g., "username").

```javascript
// Client-side (JS SDK)
const authData = await pb.collection("users")
  .authWithPassword('test@example.com', '1234567890');

console.log(pb.authStore.isValid);
console.log(pb.authStore.token);
console.log(pb.authStore.record);

pb.authStore.clear(); // "logout"
```

**API endpoint:** `POST /api/collections/{collectionIdOrName}/auth-with-password`

Body: `{ identity, password, identityField? }`

### One-Time Password (OTP)

Enable **One-time password (OTP)** on auth collections. PocketBase returns an `otpId` even if a user with the provided email does not exist (enumeration protection).

```javascript
// Request OTP
const req = await pb.collection('users').requestOTP('test@example.com');

// Authenticate with OTP code
const authData = await pb.collection('users').authWithOTP(req.otpId, "YOUR_OTP");
```

**API endpoints:**
- `POST /api/collections/{collectionIdOrName}/request-otp` -> returns `{ otpId }`
- `POST /api/collections/{collectionIdOrName}/auth-with-otp` -> body: `{ otpId, password }`

**Note:** OTP alone is less secure. For critical apps, pair with MFA.

### OAuth2

Requires registering an OAuth2 app with the provider to obtain Client ID and Secret. Register redirect URL as `https://yourdomain.com/api/oauth2-redirect`.

**All-in-One Method (Recommended):**
```javascript
const authData = await pb.collection('users').authWithOAuth2({
  provider: 'google'
});
console.log(pb.authStore.token);
```

**Manual Code Exchange:** Use two endpoints -- one displaying provider links, another handling the redirect.

**API endpoint:** `POST /api/collections/{collectionIdOrName}/auth-with-oauth2`

Body: `{ provider, code, codeVerifier, redirectUrl, createData? }`

### Multi-Factor Authentication (MFA)

Available in PocketBase v0.23+. Requires authentication with two different methods.

**Flow:**
1. User authenticates with Method A
2. On success, a 401 response returns `{ "mfaId": "..." }`
3. User authenticates with Method B, adding the `mfaId` parameter
4. Success returns standard auth response with token

```javascript
try {
  await pb.collection('users')
    .authWithPassword('test@example.com', '1234567890');
} catch (err) {
  const mfaId = err.response?.mfaId;
  if (!mfaId) throw err;

  const result = await pb.collection('users')
    .requestOTP('test@example.com');
  await pb.collection('users')
    .authWithOTP(result.otpId, 'EMAIL_CODE', { mfaId });
}
```

## Token Management

### Token Refresh

No dedicated verification endpoint. Use `authRefresh()` to verify:
```javascript
const authData = await pb.collection('users').authRefresh();
```
Returns a new token with refreshed claims or an error. Calling `authRefresh` does not invalidate previously issued tokens.

### Server-Side Token Generation

```javascript
record.newAuthToken()                           // standard auth
record.newVerificationToken()                   // email verification
record.newPasswordResetToken()                  // password reset
record.newEmailChangeToken(newEmail)            // email change
record.newFileToken()                           // protected file access (~2 min)
record.newStaticAuthToken(optCustomDuration)    // nonrenewable, custom duration
```

### Token Validation (Server-Side)

```javascript
let record = $app.findAuthRecordByToken("YOUR_TOKEN", "auth")
// Returns auth record only if token is unexpired and signature is valid
```

## Impersonation

Superusers can generate tokens to authenticate as other users:

```javascript
// Client-side
await pb.collection("_superusers").authWithPassword("admin@example.com", "1234567890");
const impersonateClient = await pb.collection("users")
  .impersonate("USER_RECORD_ID", 3600);
console.log(impersonateClient.authStore.token);
```

**API endpoint:** `POST /api/collections/{collectionIdOrName}/impersonate/{id}`

Body: `{ duration? }` (in seconds). Generated tokens are non-refreshable.

## API Keys

PocketBase has no traditional API keys. Use nonrenewable superuser impersonate tokens for server-to-server communication. Invalidate by changing the superuser password or resetting the shared auth token secret.

## Email Verification

```javascript
// Request verification email
await pb.collection('users').requestVerification('test@example.com');

// Confirm with token from email
await pb.collection('users').confirmVerification('TOKEN_FROM_EMAIL');
```

## Password Reset

```javascript
// Request password reset
await pb.collection('users').requestPasswordReset('test@example.com');

// Confirm with token and new password
await pb.collection('users').confirmPasswordReset('TOKEN', 'NEW_PASSWORD', 'NEW_PASSWORD');
```
All previous auth tokens are invalidated on successful reset.

## Email Change

```javascript
// Request email change (requires auth token)
await pb.collection('users').requestEmailChange('new@example.com');

// Confirm with token from new email
await pb.collection('users').confirmEmailChange('TOKEN', 'PASSWORD');
```

## Superuser Client Pattern (Server-Side)

For server-side actions requiring elevated permissions:

```javascript
import PocketBase from 'pocketbase';
const pb = new PocketBase('http://127.0.0.1:8090');

// Authenticate as superuser
await pb.collection('_superusers').authWithPassword('admin@example.com', 'password');

// Disable auto-cancellation for multi-user async requests
pb.autoCancellation(false);
```
