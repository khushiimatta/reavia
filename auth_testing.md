# Auth Testing Playbook

## Emergent-managed Google OAuth flow
1. Login button redirects to `https://auth.emergentagent.com/?redirect=${encodeURIComponent(window.location.origin + '/auth/callback')}` — REMINDER: DO NOT HARDCODE THE URL, OR ADD ANY FALLBACKS OR REDIRECT URLS, THIS BREAKS THE AUTH.
2. After Google auth, user lands at `{redirect}#session_id={session_id}`.
3. Frontend AuthCallback reads hash via `useLocation().hash` (synchronously during render, not useEffect), calls `GET /api/auth/google/session?session_id=...`.
4. Backend calls `https://api.emergent.sh/auth/v1/env/oauth/session-data` with header `X-Session-ID`, stores `session_token` in `user_sessions` (7-day expiry), sets httpOnly cookie `session_token` (secure, samesite=none, path=/).
5. `/api/auth/me` validates: session_token cookie first → user_sessions lookup with timezone-aware expiry check → JWT access_token cookie → Bearer header fallback.
6. Users have custom `user_id` (uuid); all Mongo queries use `{"_id": 0}` projection.
7. Admin = email listed in `ADMIN_EMAILS` env (comma-separated).

## Test session injection (mongosh)
```js
use('test_database');
var userId = 'test-user-' + Date.now();
var sessionToken = 'test_session_' + Date.now();
db.users.insertOne({ user_id: userId, email: 'test.user.' + Date.now() + '@example.com', name: 'Test User', role: 'customer', created_at: new Date() });
db.user_sessions.insertOne({ user_id: userId, session_token: sessionToken, expires_at: new Date(Date.now() + 7*24*60*60*1000), created_at: new Date() });
print('Session token: ' + sessionToken);
```
Then: `curl -H "Authorization: Bearer SESSION_TOKEN"` won't work for sessions (session_token checked from cookie only); use cookie: `curl --cookie "session_token=TOKEN" $API/api/auth/me`. JWT bearer works: register via `/api/auth/register`, grab access_token cookie, or use returned body.

Browser cookie for Playwright: name `session_token`, value TOKEN, domain = preview domain, httpOnly, secure, sameSite None.

## Email/password JWT flow
- `POST /api/auth/register` {email,password(>=8),name} → sets access_token (15min) + refresh_token (7d) httpOnly cookies.
- `POST /api/auth/login` {email,password} → brute-force lockout: 5 fails = 15 min.
- `POST /api/auth/logout` clears all cookies.
- `POST /api/auth/refresh` issues new access token from refresh cookie.

## Checklist
- [ ] users docs have user_id field; queries exclude _id
- [ ] /api/auth/me returns user with role (admin if email in ADMIN_EMAILS)
- [ ] callback detection uses useLocation().hash
- [ ] AuthProvider skips /me check when hash contains session_id=
