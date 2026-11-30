# Docker, Render and Android

```mermaid
flowchart TB
  R["Public GitHub release commit · lockfile + Dockerfile"]
  R --> J["Judge · docker compose up"]
  R --> W["Render Free · same Dockerfile"]
  J --> N["Next.js · 0.0.0.0:3000"]
  N --> V[("Named volume · /data/khurak.db")]
  W --> S["Next.js · 0.0.0.0 on PORT"]
  S --> T[("Turso Cloud · libSQL engine")]
  H["Laptop · localhost:3000"] --> N
  A["WhatsApp → Android Chrome or installed PWA"] -->|HTTPS| S
```

## Judge path

The multi-stage Dockerfile uses Node 24 Debian slim for both build and runtime. It installs the lockfile with `npm ci`, builds Next.js, prunes development packages and copies production dependencies, compiled output and public assets into the runtime image. Keeping the platform-specific libSQL binding with its dependencies avoids relying on standalone tracing. Essential assets are bundled.

The Node server runs as the non-root node user. The image creates a writable volume mount point for that user. The health endpoint initializes the schema, including package photos, idempotently and reads the drafts table. Compose binds the server to all container interfaces on port 3000 and mounts `khurak_data:/data`. Runtime provider settings are optional for local startup.

Required root files in milestone 1 are `Dockerfile`, `docker-compose.yml`, `.dockerignore`, `.env.example`, `.gitignore` and `README.md`. Ignore real env files, DB files, volumes, build output and dependencies while tracking the sanitized example and lockfile. README starts with prerequisites, both exact commands, the homepage URL, initial build/network requirements, no-key sample walkthrough and how to enable optional providers.

| Runtime setting | Local default | Hosted configuration |
|---|---|---|
| `STORAGE_MODE` | `local` → `file:/data/khurak.db` | `turso` required on Render. Detect the Render environment and refuse ephemeral local storage. |
| `TURSO_DATABASE_URL`, `TURSO_AUTH_TOKEN` | Unset | Required server secrets/settings for the libSQL database. Fail readiness on missing credentials. |
| `APP_ORIGIN` | `http://localhost:3000` | Exact public HTTPS origin controlled by the team. Validate at startup and use for card links and mutation origins. Never use a client-supplied Host to form a share link. |
| `PORT`, `HOSTNAME` | 3000, 0.0.0.0 | Honor Render's injected port, bind all container interfaces. [Render port binding](https://render.com/docs/web-services) |
| `GEMINI_API_KEY`, `GEMINI_MODEL`, `ENABLE_LIVE` | Optional. Custom input uses local rules by default. Enable live explicitly with a private key and tested model ID. | Public live off unless eligible and capped. Missing key yields “Key not configured.” Homepage and demo remain usable. |
| `SARVAM_API_KEY`, `ENABLE_SARVAM` | Optional, disabled | Enable only with verified credits, an allowed voice and accepted usage terms. |

**Clean-clone acceptance.** First ensure Docker Desktop's Linux engine responds to `docker info`. Use two independent fresh checkouts/project namespaces with empty named volumes, no .env, and no inherited provider credentials. Run them sequentially to free port 3000 between trials. In one run `docker compose up`. In the other, run `docker compose up --build`. Wait for health and open the real BOLO form. Exercise A through actual publish. Recreate the container retaining that volume, then reopen the exact card and compare all three names, identifiers and instructions with the original. Avoid removing a volume that contains another run's results. Record commit, commands, health, timings, card expiry and screenshot. A registry connection for the first build and a working local Docker engine are prerequisites.

## Public path and storage

1. Verify a free Render workspace and free Turso allowance. Provision a **libSQL-engine** DB. Use the direct remote primary endpoint with the Node libSQL client and a scoped DB token. There is no local replica or sync step. Check the remaining quota, account verification and disabled overages. [Turso setup](https://docs.turso.tech/quickstart) · [Client reference](https://docs.turso.tech/sdk/ts/reference)
2. Build the same release commit as a Docker web service and record its SHA and public origin. Keep migrations restart-safe and backward-compatible with the prior release. Check DB reachability/readiness and one test write. The public homepage, editor and patient link require no login.
3. On a phone using cellular data, open a new card from WhatsApp, then reopen the same link after a Render restart and redeploy. Exercise a cold first visit after an idle interval and record its time. Render's documentation describes idle sleep and an ephemeral filesystem. A public hostname alone cannot establish persistence. [Render Free](https://render.com/docs/free)
4. A DB outage gives 503 plus retry. Do not create a replacement local card. During Render downtime the hosted URL is unavailable. Local Compose can reproduce the workflow with independent data. If the URL fails cross-device or persistence checks, leave it off the optional submission field and label any local-only recording accurately.

## Android access and device checks

Serve the responsive site over HTTPS. Define a manifest with stable `id: "/"`, `start_url: "/"`, `scope: "/"`, name, short name, `display: "standalone"`, theme/background colors and 192px/512px PNG icons (include a maskable variant). Never set a private draft or card as the app start URL. Browser menu installation is the baseline. Optional install-prompt UI appears only when the browser offers it. [Chrome installation criteria](https://web.dev/articles/install-criteria) · [Chrome menu installation](https://developer.chrome.com/blog/update-install-criteria)

Begin without a service worker. Test menu install, standalone relaunch, back navigation, mic permissions, audio after user tap and opening ordinary HTTPS links without installation on the target Android version. If that version needs a worker for the desired install experience, justify a minimal network-only worker and retest. Apply no-store to editor/card HTML, RSC payloads, API responses and audio. Patient self-reports and reminder preferences are stored locally under a pseudonymous key. The device journal stores no medicine names, transcripts or phone numbers. On offline navigation show the platform's honest unavailable state. Confirm caches in DevTools and recheck an expired link after navigating back. The patient can use a normal browser even if installation is unavailable.

## Current delivery scope

The team selected local Docker and GitHub for this revision. Render and Turso configuration is provided for a later deployment. The WhatsApp action stays disabled for a local link. Cross-device delivery and physical handset audio require a separate rehearsal. Neither local engine startup nor a passing CI build establishes that a public app is running.

Small uploaded package photos share the SQLite volume or configured Turso database. The server caps each encoded WebP at 32 KiB and all stored photo bytes at 16 MiB. Full capacity leaves the no-photo handoff available. Expired photos are removed during normal database access. The deployment needs persistent database storage for cross-device uploads. Reference assets, their credits and catalog coverage are described in [Reference images](REFERENCE_IMAGES.md).

## V2 storage and reminder delivery

The image ships the licensed reference WebPs under `public/references`. Optional uploads, caregiver pairs and minimal event records use the same SQLite volume or configured libSQL database. Initialize the schema by starting the service normally. Opening a patient card and caregiver inbox on the same reachable origin enables foreground alerts. Public hosting, a scheduler, a push service and WhatsApp credentials are outside the local deployment. [Channel assessment](REMINDERS.md)
