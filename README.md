# blackbox.ghostlogic.tech

The dashboard for GhostLogic Blackbox. Sign in with Google or GitHub, mint
scoped agent keys, view your forensic audit chain.

## Architecture

```
Browser
  └─ OAuth (Google / GitHub)  ──► Auth.js v5 here
                                   └─ jwt callback POSTs verified identity to
                                      api.ghostlogic.tech/api/v1/auth/oauth-exchange
                                      and stashes the returned session_token
                                      on the JWT (httpOnly cookie, never
                                      reaches browser JS).

User clicks "Mint key"
  └─ server action calls /api/v1/me/keys with X-Session-Token
       └─ FastAPI resolves session, mints `gl_agent_*`, returns plaintext ONCE
            └─ page redirects to ?minted=<plaintext>; user copies, navigates
               away, plaintext is never recoverable from server again.
```

The dashboard owns nothing forensic — `auth.db` (users, endpoints, agent_keys,
user_audit hash chain, idempotency, sessions) lives in the FastAPI Blackbox
server. This app is presentation + OAuth.

## Local development

```bash
cp .env.example .env.local
# Fill in:
#   AUTH_SECRET (openssl rand -hex 32)
#   AUTH_GOOGLE_ID / SECRET, AUTH_GITHUB_ID / SECRET
#   BLACKBOX_API_URL=http://localhost:8080

npm install
npm run dev   # localhost:3001
```

The FastAPI server (`Ghost_Logic/server_fastapi_v2.py`) must be running with
`BLACKBOX_SCOPED_KEYS=1` and a writable `BLACKBOX_AUTH_DB`.

## OAuth provider setup

**Google:** Cloud Console → Credentials → Create OAuth client ID (Web app)
- Authorized redirect URI: `http://localhost:3001/api/auth/callback/google`
  (and `https://blackbox.ghostlogic.tech/api/auth/callback/google` for prod)

**GitHub:** Settings → Developer settings → OAuth Apps → New OAuth App
- Authorization callback URL: `http://localhost:3001/api/auth/callback/github`
  (and the prod URL)

## Production deploy

Static-friendly Next.js standalone build. Hosting flexibility:
- Vercel: zero-config
- Cloudflare Pages: works with `@cloudflare/next-on-pages`
- Self-host: `npm run build && npm start` (port 3001)

The `BLACKBOX_API_URL` should point at the FastAPI server's public URL
(`https://api.ghostlogic.tech` in prod). The Next.js server makes
server-to-server calls; the browser never sees the Blackbox API directly.

## Pages

| Route | Purpose |
|---|---|
| `/` | Landing + sign-in (Google + GitHub) |
| `/dashboard` | Endpoints + active keys, with revoke action |
| `/dashboard/endpoints/new` | Create an endpoint |
| `/dashboard/keys/new` | Mint a key (one-time plaintext display) |
| `/dashboard/audit` | Hash-chain viewer + integrity verification |

## Forensic invariants enforced

1. Plaintext keys never stored in this app (passed through, displayed once,
   forgotten on next render).
2. Session tokens (`gl_session_*`) live inside Auth.js's JWT, encrypted with
   `AUTH_SECRET`, in an httpOnly cookie. Browser-side JS cannot read them.
3. Cross-user actions (revoking another user's key, listing another user's
   endpoints) return 404 — enforced server-side in FastAPI.
4. Sign-out revokes the Blackbox session via `/api/v1/auth/logout` first,
   then clears the Auth.js cookie. The revocation is itself a forensic
   audit event in the user's chain.

## License

Apache-2.0
