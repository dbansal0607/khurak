# Docker Verification — Khurak

**Verification date:** 2026-11-30  
**Docker Engine:** `29.9.3` · **Docker Compose:** `v5.7.1` · **Base Image:** `node:24-bookworm-slim`

---

## Configuration Summary

- **`Dockerfile`**: Two-stage build (`build` → `runtime`) running Next.js as non-root `node` user on `0.0.0.0:3000` with `KHURAK_DATA_DIR=/data`.
  - **Phase 6 fix applied:** Added `COPY --from=build /app/next.config.ts ./next.config.ts` to the `runtime` stage after observing that omitting `next.config.ts` caused `next start` to emit `X-Powered-By: Next.js` instead of honoring `poweredByHeader: false`.
- **`docker-compose.yml`**: Single `web` service mapping `3000:3000`, mounting persistent named volume `khurak_data:/data`, setting `STORAGE_MODE: local`, safe optional defaults (`ENABLE_LIVE=false`, `ENABLE_SARVAM=false`), and a container health check against `http://127.0.0.1:3000/api/health`.
- **`.env` requirement**: Confirmed `.env` is **not** present (`Test-Path .env` → `False`). Startup succeeds with zero secrets or API keys.

---

## Executed Commands & Observed Results

### 1. Clean-Environment Build & Startup

```sh
docker compose down -v
docker compose up --build -d --wait --wait-timeout 180
```

- Volume `khurak-main_khurak_data` removed and recreated cleanly.
- Image `khurak-main-web` built (`next build --webpack` compiled all routes, `npm prune --omit=dev` removed 39 dev packages).
- Container `khurak-main-web-1` started and reached `(healthy)` status on `0.0.0.0:3000->3000/tcp`.
- Runtime log confirmed:
  - `▲ Next.js 16.4.6`
  - `✓ Ready in 302ms`
  - `✓ Running next.config.ts took 180ms`

### 2. Port, Health, Headers & Application Verification

Executed against `http://localhost:3000`:

| Check | Result |
|---|---|
| `GET /api/health` | `200` `{"ready":true}` |
| `GET /` | `200`, renders Khurak BOLO workspace (`दवा का कार्ड बनाएँ`), `Cache-Control: private, no-cache, no-store, max-age=0, must-revalidate`, `X-Frame-Options: DENY`, `Referrer-Policy: no-referrer`, `X-Content-Type-Options: nosniff`, `X-Powered-By: null` |
| End-to-end browser journey (Chrome on `http://localhost:3000`) | Dictated `"Dolo one tablet in the evening at 7 pm and Telma one tablet in the morning"`, set `reminderTime: "08:00"`, clicked **Confirm reviewed**, opened published card: verified `19:00`, `Dose reminder · 08:00`, and `consoleErrors=[]` |

### 3. Persistence Across Container Recreation (`scripts/compose-smoke.mjs`)

```sh
node scripts/compose-smoke.mjs
```

- Published `Demo A` (`08:30` `1 गोली`, `20:15` `1/2 गोली`) with a decoded/re-encoded WebP actual-package photo (`2x2` test PNG converted via Sharp).
- Verified unauthenticated `GET /api/package-photos/[id]` returned `404` prior to publish and `200` (`WEBP` header) after publish.
- Verified private transcript did not appear in public `/c/[token]` HTML.
- Recreated container via `docker compose up --force-recreate --no-build -d --wait --wait-timeout 150`.
- Re-fetched the same `/c/[token]` URL and `/api/package-photos/[id]` URL after recreation:
  - **Output:** `Keyless publication, card and package-photo persistence passed after container recreation.`

### 4. Clean Shutdown

```sh
docker compose down
```

- Stopped and removed `khurak-main-web-1` container and network while retaining `khurak-main_khurak_data`.
