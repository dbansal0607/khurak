# Final QA Report — Khurak

**QA date:** 2026-11-30  
**Target build:** `khurak@1.0.0` (Next.js 16.4.6, Node.js `v24.14.1`, Docker `29.9.3`)

---

## 1. Feature Summary

| Metric | Count | Notes |
|---|---|---|
| **Total identified features** | **28** | `F1`–`F28` (see [PROJECT_AUDIT.md](PROJECT_AUDIT.md) & [FEATURE_TEST_REPORT.md](FEATURE_TEST_REPORT.md)) |
| **Implemented features** | **28** | 26 core/Docker features implemented and verified end-to-end; 2 optional provider integrations (`F5` Live Gemini, `F22` Live Sarvam TTS) implemented with verified disabled/mocked paths |
| **Passing automated/verified feature groups** | **26** | All testable local, browser, API, SQLite persistence, and Docker features **PASS** |
| **Blocked / external-credential features** | **2** | Live external API calls for `F5` (Gemini) and `F22` (Sarvam) are **BLOCKED** locally because no API keys (`GEMINI_API_KEY`, `SARVAM_API_KEY`) are configured |
| **Failing tests** | **0** | Zero failing checks across all executed suites |

---

## 2. Test Execution Breakdown

| Suite / Check | Command | Passed | Failed | Skipped | Notes |
|---|---|---|---|---|---|
| Dependency verification | `npm ls --depth=0` | 1 | 0 | 0 | Clean dependency tree, 0 missing peer/runtime modules |
| Static linting | `npm run lint` (`oxlint --deny-warnings`) | 83 files | 0 | 0 | 0 warnings, 0 errors |
| Strict type checking | `npm run typecheck` (`tsc --noEmit`) | 1 | 0 | 0 | Strict TypeScript clean |
| Unit & integration tests | `npm test` (`node scripts/test.mjs`) | **46** | **0** | **0** | Includes all upstream caregiver/reference tests plus `saveHandoff`, `localizeCard`, irregular voice punctuation/points, `1-0-1`, PRN triggers, and `reminderTime` |
| Production Chrome E2E | `npm run test:e2e` (`playwright test`) | **19** | **0** | **0** | Includes `caregiver.spec.ts`, `Dolo` dual-pack test, snooze/acknowledge flow, mandatory patient phone, irregular voice/point extraction, BHEJO end-step course date + pharmacist contact persistence, interactive tracker boxes, strip/bottle visuals, and multi-language switchers |
| Production build | `npm run build` (`next build --webpack`) | 1 | 0 | 0 | All routes and static assets generated cleanly |
| Docker Compose build & smoke | `docker compose up --build` + `node scripts/compose-smoke.mjs` + Chrome live check | 1 | 0 | 0 | Verified keyless startup (`DOT_ENV_EXISTS=False`), `3000:3000`, health check, Demo A + WebP photo persistence across `--force-recreate`, and live 3-line workflow with 0 console/page errors |
| Targeted Phase 3/4 verification | `phase3_verify.mjs`, `phase3_extra.mjs` | 23 | 0 | 0 | Verified security headers, error codes, DB schema, restart persistence, audio state machine, rate limits, zero browser console/page errors |

---

## 3. Bugs Fixed During QA

1. **Local parser `"evening"` + clock time (`lib/local-extraction.ts`):** Added `"evening"` (`16:00–22:59`) to slot+clock qualifier resolution and contradiction guards (`evening` + `am`, `< 16:00`, `>= 23:00`).
2. **Named-period `reminderTime` ignored in patient wallet (`lib/tracking.ts`, `components/ReminderPanel.tsx`, `components/PatientCard.tsx`):** Wired explicitly reviewed `dose.reminderTime` into `futureClocks()`, `ReminderPanel`, dose card labels, and in-app alert banners while preserving zero invented clock times when `reminderTime` is omitted.
3. **Missing UI error mapping for `403 ORIGIN` (`lib/ui-copy.ts`):** Added localized `ORIGIN` error messages across `en`, `hi`, and `hinglish`.
4. **Stale `409 Conflict` photo lookups on publish (`components/ReviewPhoto.tsx`, `components/ReviewEditor.tsx`):** Passed `disabled={busy}`, prevented re-fetching unchanged identities across revision bumps, and kept `busy` locked through route navigation to `/bhejo/[id]`.
5. **Whitespace-only review reason & `<details>` state (`lib/domain.ts`, `components/ReviewEditor.tsx`):** Trimmed `row.reason` in `issuesFor()`/`needsReason` to match Zod validation and tracked `<details>` open state across re-renders.
6. **Runtime `X-Powered-By` header in Docker (`Dockerfile`):** Copied `next.config.ts` into the `runtime` image so `poweredByHeader: false` applies inside Docker.

---

## 4. Remaining Limitations

- **External API keys unconfigured (`F5`, `F22`):** Live Gemini extraction and live Sarvam TTS require valid server-side API keys (`GEMINI_API_KEY` + `GEMINI_MODEL` + `ENABLE_LIVE=true`; `SARVAM_API_KEY` + `ENABLE_SARVAM=true`). Without keys, the app cleanly uses Local Rules / Demo Mode and browser Web Speech with readable fallback.
- **Physical device & manual checks:** Real Windows Wispr Flow hotkey dictation, physical Android Chrome audio/PWA install, and physical printed label fit require manual device rehearsal.
- **Two-device WhatsApp delivery (`F17`):** Requires a public HTTPS deployment origin (`APP_ORIGIN`), evaluated in Phase 8.
- **Temporary photo upload budget:** Superseded unpublished uploads in `package_photos` expire automatically with their draft (7 days) against the 16 MiB total DB photo cap.

---

## 5. Build & Docker Verification

- **Production build:** `npm run build` (`next build --webpack`) passed with all 11 App Router entries and static assets generated cleanly.
- **Docker verification:** `docker compose up --build` starts `khurak-main-web-1` cleanly without `.env` or secrets, exposes `http://localhost:3000`, passes `/api/health`, enforces security/cache headers (`X-Powered-By` omitted), and persists cards and WebP package photos in `khurak_data` across container recreation (`scripts/compose-smoke.mjs`). See [DOCKER_VERIFICATION.md](DOCKER_VERIFICATION.md).

---

## 6. Final Readiness Decision

**READY FOR PHASE 8 DEPLOYMENT.** All core features, production builds, security/validation boundaries, automated unit/integration/E2E suites, and keyless Docker startup pass verification with zero failing checks.
