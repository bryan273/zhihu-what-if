# Zhihu OAuth Integration Blueprint (Ready for App ID & App Key)

Status: **Waiting for `App ID` and `App Key`** from the Zhihu Hackathon Season 3 project page (available after project creation).

## 1. Security & Secret Rules (HANDOFF.md sections 6 & 9)
- `ZHIHU_APP_ID` (public client id, can be returned by `/whatif-ai/health` or `/whatif-ai/oauth/start`).
- `ZHIHU_APP_KEY` (secret: NEVER in frontend code, git repo, logs, or browser storage).
- Store `ZHIHU_APP_ID` and `ZHIHU_APP_KEY` in GitHub Secrets on `bryan273/paper-repro-agentv2`, then sync ONLY those secrets via `set-whatif-secrets.yml` (never `set-supabase-secrets.yml`).

## 2. Backend Routes (`C:\w\v2push\supabase\functions\whatif-ai\index.ts`)
1. `GET /whatif-ai/health`:
   - Add `"zhihu_oauth": Boolean(Deno.env.get("ZHIHU_APP_ID") && Deno.env.get("ZHIHU_APP_KEY"))`.
2. `GET /whatif-ai/oauth/start?redirect_uri=...`:
   - Validates `redirect_uri` is strictly on `ORIGINS` (`https://getunfoldia.com/whatif/` or localhost).
   - Generates a random CSRF `state` (signed HMAC or short-lived nonce) and returns `{ authorize_url, state }`.
3. `POST /whatif-ai/oauth/exchange`:
   - Accepts `{ code, redirect_uri }`.
   - Exchanges `code` server-side with Zhihu OAuth token endpoint using `ZHIHU_APP_ID` + `ZHIHU_APP_KEY`.
   - Fetches minimal user profile (`name` / `avatar_url`) server-side.
   - Returns ONLY `{ ok: true, user: { name, avatar } }` (never returns `ZHIHU_APP_KEY` or raw refresh tokens).

## 3. Frontend (`static/index.html`, `static/game.js`, `static/i18n4.js`)
- Show a subtle "Sign in with Zhihu" button in the top bar / setup screen only when `ai.zhihu_oauth === true`.
- Clicking it stores `state` in `sessionStorage` and redirects to `authorize_url`.
- On return (`?code=...&state=...`), verify `state`, strip query params via `history.replaceState`, call `POST /whatif-ai/oauth/exchange`, prefill player `nick` / badge, and persist in `localStorage`.

## 4. Deployment Order (Ask Bryan before pushing `v2push` `main`)
1. Verify official Zhihu OAuth authorize/token/userinfo URLs from the hackathon project console.
2. Add `ZHIHU_APP_ID` & `ZHIHU_APP_KEY` to `set-whatif-secrets.yml` and GitHub Secrets.
3. Implement routes in `whatif-ai/index.ts`, run `npx -y deno@2.5.6 check`, ask Bryan before pushing `v2push` `main`.
4. Implement frontend button + callback, run `pytest`, `check_cases.js`, `build_static.py`, and deploy to `unfoldia-site`.
