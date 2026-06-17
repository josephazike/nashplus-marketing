# LSO Review Gate — setup (founder, one-time)

A branded, **non-public** review URL at `https://lso.nashplus.dev` for a Law
Society of Ontario reviewer. Gated by an unguessable secret link, never indexed,
zero paid Vercel features. The public apex (`nashplus.dev`) is untouched.

## 1. Generate the secret token (do NOT commit it)

```bash
openssl rand -hex 32      # 64-char hex token, e.g. 3f9c...<64 hex chars>
# or:  node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Keep this value private. It lives **only** in Vercel env + the review link you
send. It is never stored in the repo.

## 2. Set the env var in Vercel

Project → **Settings → Environment Variables**

| Name | Value | Environments |
| --- | --- | --- |
| `LSO_REVIEW_TOKEN` | *(the token from step 1)* | Production (Preview optional) |

Redeploy after saving so the middleware picks it up. **Fail-closed:** if this var
is unset, `lso.nashplus.dev` returns `401` for everyone.

## 3. Add the review subdomain in Vercel

Project → **Settings → Domains** → add `lso.nashplus.dev`.

- Do **NOT** add the apex `nashplus.dev` — it stays dark/unpointed for launch day.
- Vercel's Domains tab will show the DNS record to create (next step).

## 4. DNS at name.com

Add the record Vercel shows. It will be a CNAME:

| Type | Host | Value | TTL |
| --- | --- | --- | --- |
| `CNAME` | `lso` | `cname.vercel-dns.com` | default |

(If the Domains tab shows a different target, use that exact value.) No apex
record is added.

## 5. Share the review link

```
https://lso.nashplus.dev/?key=<LSO_REVIEW_TOKEN>
```

On first open, the middleware sets an httpOnly cookie and redirects to the clean
URL (`https://lso.nashplus.dev/`), so the reviewer can browse the whole site
without the key reappearing in the address bar. Anyone hitting `lso.nashplus.dev`
without the key (or cookie) gets a minimal "Access restricted" page.

## Guarantees

- **Real subdomain, not vercel.app** — served at `lso.nashplus.dev`.
- **Not public** — secret-link gate in `proxy.ts`, cookie-backed.
- **Not indexable** — every response on the review host emits
  `X-Robots-Tag: noindex, nofollow`, and `robots.txt` Disallows the host.
- **Hobby-plan only** — pure app-level middleware, no Vercel paid features.
- **Apex untouched** — apex de-noindex / `metadataBase` / canonical / sitemap
  pinning are unchanged; the launch-day cutover is unaffected.
