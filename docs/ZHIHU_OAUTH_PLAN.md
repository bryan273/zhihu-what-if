# Zhihu OAuth Integration Blueprint (Verified Against Official Docs)

Status: **Waiting for `app_id` and `app_key`**.
- **Hackathon Portal (`https://www.zhihu.com/hackathon?activity_code=zhihu_hackathon_2026_p3`)**: button `创建项目` opens **5 Dec 10:00 Beijing time** (`创建项目通道将于12月5日10:00开启`).
- **Official Open Platform Docs (`https://developer.zhihu.com/docs?key=zhihu_oauth_integrated`)**: also lists email application to `openplatform@zhihu.com` with subject `<公司/组织/产品名称>申请接入知乎 OAuth 服务` (app name, intro, >=256x256 icon attachment, `redirect_uri`, applicant name/phone/Zhihu profile URL, requested scopes).

## 1. Official Endpoints (Verified 3 Dec 2026)
1. **Authorize URL (GET redirect)**:
   `https://openapi.zhihu.com/authorize?redirect_uri={redirect_uri}&app_id={app_id}&response_type=code`
2. **Callback query parameter**:
   `{redirect_uri}?authorization_code={authorization_code}`
   *(Note: parameter name is `authorization_code`, not `code`.)*
3. **Token Exchange (POST `application/x-www-form-urlencoded`, server-side only)**:
   - URL: `https://openapi.zhihu.com/access_token`
   - Body: `app_id`, `app_key`, `grant_type=authorization_code`, `redirect_uri`, `code={authorization_code}`
   - Response: `{ "access_token": "...", "token_type": "Bearer", "expires_in": 3600 }`
4. **Redirect URI to register**:
   `https://getunfoldia.com/whatif/`

## 2. Security & Secret Rules (HANDOFF.md sections 6 & 9)
- `ZHIHU_APP_ID`: public client id (safe to return from `/whatif-ai/oauth/start`).
- `ZHIHU_APP_KEY`: secret (NEVER in frontend code, git repo, logs, or browser storage).
- Store `ZHIHU_APP_ID` and `ZHIHU_APP_KEY` in GitHub Secrets on `bryan273/paper-repro-agentv2`, then sync ONLY those secrets via `set-whatif-secrets.yml` (never `set-supabase-secrets.yml`).

## 3. Backend Routes (`C:\w\v2push\supabase\functions\whatif-ai\index.ts`)
1. `GET /whatif-ai/health`:
   - Add `"zhihu_oauth": Boolean(Deno.env.get("ZHIHU_APP_ID") && Deno.env.get("ZHIHU_APP_KEY"))`.
2. `GET /whatif-ai/oauth/start?redirect_uri=...`:
   - Validates `redirect_uri` is on `ORIGINS` (`https://getunfoldia.com/whatif/` or localhost).
   - Returns `{ authorize_url }` built with `ZHIHU_APP_ID`.
3. `POST /whatif-ai/oauth/exchange`:
   - Accepts `{ authorization_code, redirect_uri }`.
   - Exchanges `authorization_code` server-side at `https://openapi.zhihu.com/access_token` (`application/x-www-form-urlencoded`).
   - Returns signed/minimal login confirmation without exposing `ZHIHU_APP_KEY` or raw secret credentials.

## 4. Frontend (`static/index.html`, `static/game.js`, `static/i18n4.js`)
- Show a subtle "Sign in with Zhihu" button in the top bar / setup screen only when `ai.zhihu_oauth === true`.
- On return (`?authorization_code=...`), strip query params via `history.replaceState`, call `POST /whatif-ai/oauth/exchange`, and show signed-in badge in `localStorage`.

## 5. Deployment Order (Ask Bryan before pushing `v2push` `main`)
1. Obtain `app_id` & `app_key` (on 5 Dec 10:00 via `创建项目` or via `openplatform@zhihu.com`).
2. Add `ZHIHU_APP_ID` & `ZHIHU_APP_KEY` to `set-whatif-secrets.yml` and GitHub Secrets.
3. Implement routes in `whatif-ai/index.ts`, run `npx -y deno@2.5.6 check`, ask Bryan before pushing `v2push` `main`.
4. Implement frontend button + callback, run `pytest`, `check_cases.js`, `build_static.py`, and deploy to `unfoldia-site`.
