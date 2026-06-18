# LSO Review Gate — setup (founder, one-time)

A branded, **non-public** review URL at `https://lso.nashplus.dev` for a Law
Society of Ontario reviewer. Gated by **HTTP Basic Auth** (the browser's native
username/password dialog), never indexed, zero paid Vercel features. The public
apex (`nashplus.dev`) is untouched. The domain + DNS are already live.

## 1. Choose credentials (do NOT commit them)

The reviewer **types** these into the browser dialog, so keep them clean and
typeable — a short username and a readable multi-word password (not a long hex
string).

- Username: e.g. `lso-review`
- Password: e.g. 4–5 readable words or ~16 readable chars.

The suggested pair for this rollout is in the PR description. Keep both private —
they live **only** in Vercel env. They are never stored in the repo.

## 2. Set the env vars in Vercel

Project → **Settings → Environment Variables**

| Name | Value | Environments |
| --- | --- | --- |
| `LSO_REVIEW_USER` | *(the username)* | Production |
| `LSO_REVIEW_PASS` | *(the password)* | Production |

Redeploy after saving so the middleware picks them up. **Fail-closed:** if either
var is unset, `lso.nashplus.dev` returns `401` for everyone.

> The old `LSO_REVIEW_TOKEN` env var from the secret-link gate is **no longer
> used** and can be deleted once this is merged and deployed.

## 3. Domain & DNS — already done

`lso.nashplus.dev` is already added in Vercel (**Settings → Domains**) and the
name.com `CNAME lso → cname.vercel-dns.com` record is live. The apex
`nashplus.dev` stays dark/unpointed for launch day — no apex record is added.

## 4. Share access with the reviewer

Send them:

```
URL:      https://lso.nashplus.dev
Username: <LSO_REVIEW_USER>
Password: <LSO_REVIEW_PASS>
```

On first visit the browser shows its native login dialog. Correct credentials let
them browse the whole site; wrong/blank credentials re-prompt. The browser
remembers the credentials for the session, so they are not re-asked on every page.

## Guarantees

- **Real subdomain, not vercel.app** — served at `lso.nashplus.dev`.
- **Not public** — HTTP Basic Auth gate in `proxy.ts`, credentials from env.
- **Not indexable** — every response on the review host (including the `401`)
  emits `X-Robots-Tag: noindex, nofollow`, and `robots.txt` Disallows the host.
- **Hobby-plan only** — pure app-level middleware, no Vercel paid features.
- **Apex untouched** — apex de-noindex / `metadataBase` / canonical / sitemap
  pinning are unchanged; the launch-day cutover is unaffected.
