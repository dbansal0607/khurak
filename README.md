# Khurak

**Product revision in progress.** The API supports exact fixtures (`demo`), keyless custom extraction (`local`) and optional Gemini (`gemini`). Local rules accept English, Hindi and common Hinglish package instructions. For example, `Zedara one tablet at night for five days` creates a candidate for review. Ambiguous timings stay blank and unsupported clauses require clarification. The next milestone connects the three-language workspace to these contracts.

**Har Dawai Ki Pehchaan, Har Khurak Ki Samajh.** Khurak helps someone match a numbered physical medicine package to a readable, spoken Hindi card. The pharmacist dictates a fictional prescription, checks the extracted details and prints the same number and shape that the patient sees on their phone.

## Run from a fresh clone

Start Docker Desktop in Linux-container mode. From the repository root, run:

```sh
docker compose up
```

Open **[the pharmacist workspace](http://localhost:3000)**. The first build needs internet access to download the base image and npm packages. Demo Mode starts without an environment file, an account or provider keys. To rebuild explicitly:

```sh
docker compose up --build
```

The web process binds to port 3000. A named volume, `khurak_data`, holds the SQLite database. Stop with `docker compose down`. Starting the same Compose project again reuses the volume. Check readiness at [the health endpoint](http://localhost:3000/api/health).

## Try a complete handoff

1. On **Bolo**, choose **Use a sample → Exact times & different doses**. That example uses a fictional package named Demo A. The transcript is editable. Click **Banao · Build card**.
2. On **Check**, compare both amounts and both times with the fictional source. The example has one tablet at 08:30 and half a tablet at 20:15. Each occurrence has its own timing, amount and unit. You can use morning, afternoon or night instead of an exact local clock time. An as-needed schedule has its own condition and limit.
3. If you change an instruction, record what you checked. Confirm the package match, inspect the Hindi preview, tick the simulated review assertion and select **Verify review**. Select **Publish card** after verification.
4. On **Bhejo**, print the single matching label for Demo A. Apply it to a dummy outer package with the original markings visible. Open the patient card in a separate browser session. Both dose entries keep the same number and shape. Tap **सुनिए** for Hindi audio on a supported device.
5. For a demonstration of ambiguity, try **Three medicines**, **Food correction**, **Package mismatch** or **Unclear medicine**. These examples intentionally need reconciliation. Khurak keeps the submitted transcript and blocks incomplete publication.

**Sharing.** The card opens without a login. A public HTTPS deployment enables WhatsApp click-to-chat. The pharmacist chooses whether to send the prepared message. A localhost link is usable on the same computer. The patient WhatsApp number stays in browser memory. The pharmacist callback number is public only with explicit consent.

## Voice and audio

- **Windows Wispr Flow.** Set up Flow separately, select Hinglish, focus Medicine instructions and use the configured dictation shortcut. Default Windows push-to-talk is Ctrl + Win. Read what Flow actually inserted. If its cleanup removes a correction, use a raw setting or dictate the correction as a second insertion.
- **Browser mic.** On localhost or HTTPS, Khurak detects browser recognition when available. Denied permission, unsupported recognition and network failure leave the field editable. The browser or Flow may use its provider's speech service. Khurak receives text.
- **Patient audio.** The card selects a Hindi voice exposed by the device. It also works as readable HTML with JavaScript off. If local synthesis fails and server-side Sarvam is enabled, individual dose buttons offer the optional provider. Hindi is the release language. Marathi, Tamil and Bengali await fluent review and device checks.
- **Android installation.** Open the HTTPS site in Chrome and use its install menu where supported. A web manifest and 192px, 512px and maskable icons are included. The patient link works in a normal browser. Cards are online-only.

## Extraction, review and seven-day limits

Demo Mode recognizes the complete listed samples and selected equivalent transcriptions. Extra medicine names, changed numbers and unsupported text need live extraction or a supported sample. For **Live Gemini**, set `ENABLE_LIVE=true`, a private `GEMINI_API_KEY` and an eligible `GEMINI_MODEL` that accepts structured outputs. For optional speech, set `ENABLE_SARVAM=true` and `SARVAM_API_KEY`. Use fictional inputs and confirm your own free allowances before enabling either. Restart after changing environment variables. The example file lists the settings. [Gemini structured output](https://ai.google.dev/gemini-api/docs/structured-output) · [Sarvam speech synthesis](https://docs.sarvam.ai/api-reference/text-to-speech/convert)

Both extraction modes require review. The server checks medicine identities, dose quantities and units, distinct timings, PRN constraints and the current revision. Changing a verified draft invalidates the prior sign-off. Publication writes one immutable card in a database transaction. Repeating the same authorized request returns the same link.

- A private draft and review expire **seven days after draft creation**.
- A published card expires **seven days after publication**, even if its draft expires first.
- Reading, editing and printing do not extend either lifetime. Expired records are inaccessible immediately. Database traffic, including health checks, triggers indexed cleanup at most once per minute. A sleeping host resumes cleanup when it wakes.
- Patients receive the approved public wording. Raw transcripts, private review reasons and editor credentials stay private. Anyone with the card link can read it until expiry. Treat database files as sensitive.

## Development and testing

Use Node 24 and npm. The project includes an npm lockfile.

```sh
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000). Local SQLite files are created in the ignored `.data/` folder. For a custom port, set `APP_ORIGIN` to the exact browser origin, including scheme and port. Set `KHURAK_DATA_DIR` to use another local data directory.

```sh
npm test
npm run build
npm run test:e2e
```

The unit and storage tests cover the supplied examples, unsupported input, missing credentials and provider failures, PRN, exact times, different doses, concurrent publish/replay, private ownership and expiry boundaries. The Playwright suite starts its own production server and isolated database. On Windows it uses installed Google Chrome. On Linux install Playwright Chromium with `npx playwright install chromium`. Use `KHURAK_E2E_PORT` if port 3187 is occupied.

## Render and Turso

Use the repository Dockerfile on Render with a free web service and the included blueprint, subject to your account's current limits. Provision a Turso **libSQL-engine** database, supply `TURSO_DATABASE_URL` and `TURSO_AUTH_TOKEN` on Render, and set `STORAGE_MODE=turso`. Khurak uses Render's public origin automatically unless you specify `APP_ORIGIN` for a custom HTTPS domain. The server honors Render's port. Keep provider keys server-side and paid overages disabled. The hosted build refuses local ephemeral storage.

Test a real card from a second phone on cellular data and reopen it after redeploy before submitting a public URL. Check the actual account allowances, cold-start experience, and Hindi pronunciation on the recording device. [Deployment plan](docs/DOCKER_AND_DEPLOYMENT.md) · [Render free service limits](https://render.com/docs/free) · [Turso plans](https://turso.tech/pricing)

## Submission materials

[Pitch deck (PDF)](submission/Khurak-pitch.pdf) · [170-second video storyboard and submission checklist](docs/SUBMISSION_CHECKLIST.md) · [Architecture and diagrams](docs/ARCHITECTURE.md)

This hackathon prototype uses fictional prescriptions and dummy packages. Review is a user assertion. Khurak does not verify professional credentials or provide medical advice.
