# Zhihu OAuth, Backup Secret Failover & User Data API Blueprint (Verified from Official `zhihu-hackathon-skill_v2026s2.zip`)

Status: **`ZHIHU_APP_ID`, `ZHIHU_APP_KEY`, and `ZHIHU_ACCESS_SECRET_BACKUP` are stored safely in gitignored `C:\w\zhihu-what-if\.env` and GitHub Secrets on `bryan273/paper-repro-agentv2`.**
*(Never print, commit, or echo any secret values in code, logs, or chat.)*

---

## 1. Official Endpoints & Exact Headers (Verified from Official `lib/oauth.mjs`)

1. **Authorize Redirect (`GET`)**:
   - `https://openapi.zhihu.com/authorize?redirect_uri=https%3A%2F%2Fgetunfoldia.com%2Fwhatif%2F&app_id=1233&response_type=code&state={state}`
   - Registered Public Callback URI: `https://getunfoldia.com/whatif/` *(Note: `127.0.0.1` / `localhost` cannot complete live Zhihu login; local UI previews configured state while real login executes on `https://getunfoldia.com/whatif/`).*
2. **Callback Query Parameters**:
   - `?authorization_code={code}&state={state}` *(fallback check `code` if `authorization_code` absent; note Zhihu callback may omit `state` in hackathon sandbox - handle gracefully).*
3. **Server-Side Token Exchange (`POST https://openapi.zhihu.com/access_token`)**:
   - `Content-Type: application/x-www-form-urlencoded`
   - Body: `app_id`, `app_key` (`ZHIHU_APP_KEY`), `grant_type=authorization_code`, `redirect_uri=https://getunfoldia.com/whatif/`, `code`
   - Returns: `access_token` (`payload.access_token || payload.data?.access_token || payload.Data?.access_token`) + `expires_in`.
4. **Authenticated User Profile (`GET https://openapi.zhihu.com/user`)**:
   - Required Headers on ALL user-scoped calls:
     - `Authorization: Bearer ${activeAccessSecret}`
     - `X-OAuth-Token: ${oauthToken}`
     - `X-Request-Timestamp: ${Math.floor(Date.now() / 1000)}`
     - `Content-Type: application/json`
   - Fields: `name || Fullname || fullname`, `avatar_url || AvatarUrl`, `headline || Headline`, `url || Url` *(schema is best-effort; never fail login if `/user` omits fields).*
5. **5 Official Zhihu User Data Endpoints (`知乎用户数据`, `https://developer.zhihu.com/api/v1/user/...`)**:
   - `contents` (`我的创作`): `/api/v1/user/contents?Limit=3&ContentType=all&Offset=0&SortField=ts&SortOrder=desc`
   - `followees` (`我的关注`): `/api/v1/user/followees?Limit=3&Offset=0`
   - `favlists` (`收藏夹`): `/api/v1/user/favlists?Limit=3` (extract first `UrlToken` for `favlist_contents`)
   - `favlist_contents` (`收藏内容`): `/api/v1/user/favlist_contents?FavlistUrlToken={token}&Limit=3&Offset=0`
   - `collections` (`近期收藏`): `/api/v1/user/collections?Limit=3`
   - *Value in WHAT IF*: Optional user-consented **"Sync Zhihu Interests to Dossier / Evidence Signals"** button for signed-in Zhihu players (activates `知乎用户数据` capability in hackathon telemetry & boosts `使用人数`!).

---

## 2. Automatic `ZHIHU_ACCESS_SECRET_BACKUP` Failover (`whatif-ai/index.ts`)
- In `zhCall()`, read primary `Deno.env.get("ZHIHU_ACCESS_SECRET")` and fallback `Deno.env.get("ZHIHU_ACCESS_SECRET_BACKUP")`.
- If the primary secret returns HTTP `401`/`403`/`429` or `j.Code === 30001` (quota exhausted), automatically retry once using `ZHIHU_ACCESS_SECRET_BACKUP`!

---

## 3. Workflow Sync (`C:\w\v2push\.github\workflows\set-whatif-secrets.yml`)
- Extend `set-whatif-secrets.yml` to push ONLY What If's 4 secrets (`ZHIHU_ACCESS_SECRET`, `ZHIHU_ACCESS_SECRET_BACKUP`, `ZHIHU_APP_ID`, `ZHIHU_APP_KEY`) to Supabase (`wzdkroxbfrlqijbeiwpk`), leaving all Unfoldia secrets untouched.
- **Safety Rule**: Ask Bryan's explicit approval before pushing `C:\w\v2push` `main`!
