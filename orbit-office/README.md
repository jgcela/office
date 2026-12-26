# Orbit Office — MVP
A browser-based virtual office built with Next.js (App Router), React, Neon and an optional n8n/AI adapter. Original procedural Three.js artwork. The old local office is independent.

## Start
Node 22+ is recommended. Run `npm ci`, `npm test`, `npm run dev` and open http://localhost:3000. Production: `npm run build && npm start`.

## What is working
- Company-scoped agents, tasks, conversations, notes and activity.
- Configurable employee role, instructions, color and pause state.
- Isometric desks, live task-dependent status, task board, review by a second agent and explicit human approval.
- Browser persistence; simulated responses always marked SIMULATION / SIMULACIÓN.
- Optional owner-only Neon storage with automatic save/load and optimistic version checks (`lib/sync.mjs`). If two devices hold different changes, the owner chooses; nothing is replaced silently. No account/user management yet.
- Owner-token protected server API that runs a task, chat or review against a configured n8n webhook or OpenAI-compatible endpoint. Only explicit interactive requests; no autonomous jobs, external tool access, budgets or retries configured by default.

## Files
Attach files in a chat (button, drag and drop or paste) or in a task that has not run yet: up to 10 files and 4 MB per message or task.
- Photos are reduced to 2048 px in the browser. PDFs, audio and short videos go as they are.
- From Word, Excel and PowerPoint (`.docx`, `.xlsx`, `.pptx`) only the text is sent, not images or charts. Text files of any extension work. Text is cut at 200,000 characters and the interface says so.
- Old Office formats, ZIP and other binaries are refused with a reason.
- The content stays in the browser that attached it (IndexedDB) and is sent to the AI provider when an agent works. Neon stores only the name, type and size, so another device shows the file as missing. Signing out deletes the files from that browser once the office is saved.
- In a chat, files from the last 12 messages are sent again so agents can answer follow-up questions, while they fit in 4 MB.
- With an OpenAI-compatible provider only images, PDF and text are supported. n8n receives `files`: `name`, `type`, and `text` or base64 `data`.

The 4 MB limit comes from the 4.5 MB request limit of Vercel Functions.

## Languages
The interface is in English by default and in Spanish on request. The EN/ES switch is in the sidebar, on the sign-in page and on public support pages; the choice is kept in the `orbit-lang` cookie, so the server already sends the page in that language. The browser language is not used.

Write interface text in English inside `tr('…')` (from `useLang()`) and add its Spanish translation to `lib/es.mjs`. API routes return errors in English and the interface translates them. `npm test` fails if a translation is missing, unused or loses a placeholder.

What people write (agent names, roles, instructions, tasks, notes) and the owner's initial office are data and are not translated. `/demo` has one fictional office per language. In live mode agents are asked to reply in the interface language unless their own instructions set another; n8n receives it as `lang` (`en` or `es`).

## Vercel / Neon
Import the repository and select the application directory (if nested). Use Next.js framework. Configure the server-only environment variables in .env.example. Never expose the database connection string or provider API key via NEXT_PUBLIC variables. Set a long random OFFICE_ADMIN_TOKEN. With DATABASE_URL configured, visit Settings, enter the token and press Connect; the table is created and saving is automatic from then on. Use a dedicated database/project. This is a single-owner MVP, not a multi-user SaaS; company separation is app-level, not an independent tenant security boundary. Do not use real sensitive data or share the administrator token with users. Configure Vercel access protection before private use. Browser storage is not encrypted.

## n8n
Create a POST webhook protected by header auth; use Authorization: Bearer YOUR_TOKEN. Set its production HTTPS URL as N8N_WEBHOOK_URL and matching token as N8N_WEBHOOK_TOKEN. The workflow receives:
```json
{"mode":"task","company":"company-id","lang":"en","agent":{"id":"agent-id","name":"Alex","role":"Development","prompt":"Instructions","memory":[],"messages":[]},"input":"Task or message"}
```
Route mode (task/chat/review) to a model or your existing workflow; return JSON `{"output":"Result text"}` within 50 seconds. Test with non-sensitive inputs first; only grant narrow tools and enforce approvals in n8n before external changes. Avoid long workflows in the synchronous request. For autonomous operations, use the separate queue described below. If n8n URL is configured it takes precedence.

## AI provider (Gemini free tier)
1. Create a key at https://aistudio.google.com/apikey. The free tier needs no card.
2. In Vercel, open the project, then Settings > Environment Variables. Add `GEMINI_API_KEY` for Production, marked Sensitive. Never paste the key in a chat, an issue or a commit.
3. Redeploy: a new variable only reaches new deployments.
4. The office now opens in Live AI. Settings can switch it to Free demo until the page is reloaded.

`GEMINI_MODEL` is optional and defaults to `gemini-3.5-flash-lite`. `gemini-3.8-flash` is more capable but took 12 to 41 seconds per reply in our tests, against about 3. Locally, put the same variables in `orbit-office/.env.local`, which Git ignores. Free limits are shown in AI Studio, and the daily quota resets at midnight Pacific time.

On the free tier [Google uses the content to improve its products](https://aistudio.google.com/docs/pricing). Send invented data only. Each request includes the agent's instructions, memory and last 12 messages.

The key is read only in `app/api/run/route.js` and is never sent to the browser. If several providers are configured, n8n comes first, then AI_BASE_URL, then Gemini. The Operations queue does not use Gemini.

## Other AI providers
Alternatively configure AI_BASE_URL (e.g. an OpenAI-compatible HTTPS /v1 base), AI_API_KEY and AI_MODEL. Set spending limits at your provider before enabling live mode. Do not activate paid inference without approval.

## Limitations
The original office task board has no background job queue; the separate Operations module below does. No real time server push across browsers, no agent-to-agent orchestration beyond review, no multi-user auth. LocalStorage is the default; Neon saving is automatic once connected. Remembering the token on a device stores it unencrypted in that browser and is opt-in. Mode defaults to live AI when a provider is configured, and to demo otherwise. A failed or interrupted task can be re-executed. Review is advisory and requires you to approve.

## Orbit Studio 3D (v2)
The office now uses Three.js procedural 3D geometry with physically lit desks, animated workers, raycast selection, drag/zoom, focus, auto-orbit and full-screen view. No external asset downloads or licenses are required. WebGL fallback keeps agent selection available. Eight software-product profiles are included in new Famitenly workspaces. Existing default role/prompt combinations are migrated without losing agent IDs, existing tasks or messages; custom profiles are preserved.

## St Mary School office (data v4)
A third workspace with eight school-communications agents and seven starter tasks, defined in `lib/stmary.mjs`. Existing browser or Neon data is migrated by appending this company; other companies are unchanged. This repository is public: keep staff names, family or student data and internal matters out of that file.

## Orbit Operations (v3): autonomous product lifecycle
The Operations page provides product registration, opt-in public support (/support/slug), ticket queues, budgets, QA, approval and PR tracking. Demo is local and never makes paid calls. The 14 configurable software profiles cover coordination, support, maintenance, analysis, documentation and cost control alongside design, development, QA and security.

Setup in this order, using a dedicated Neon database:
1. Set DATABASE_URL and a random OFFICE_ADMIN_TOKEN in Vercel; redeploy. Open Operations and connect with the admin token. Register a product, its exact GitHub owner/repo and public-safe documentation. Public intake, automatic support and automatic coding authorization default off. Never paste confidential content into product documentation.
2. If inference spend is approved, set ANTHROPIC_API_KEY and ANTHROPIC_MODEL (a model available to your account), OFFICE_WORKER_TOKEN and OFFICE_AUTONOMY_ENABLED=true; redeploy. Set a monthly request cap in Operations; also configure provider-side spend controls (the request cap is not a dollar cap). Enable execution in Operations. Agents perform a draft and independent QA in separate ticks.
3. Import integrations/n8n-orbit-tick.json into your existing n8n. Create HTTP Header Auth credentials, name Authorization, value Bearer followed by the OFFICE_WORKER_TOKEN. Select the credential in the HTTP Request node, test manually, then activate. The workflow is deliberately disabled in the export.
4. Enable product public intake only after reviewing docs and privacy needs. Share /support/PRODUCT-SLUG with customers. The receipt is private and needed to check the answer. Automatic support requires exact evidence from the product documentation and positive QA. Otherwise you approve manually. Public intake has a per-product daily cap, not bot-proof protection.
5. Optional existing uptime workflow: POST JSON {"product":"PRODUCT-SLUG","kind":"monitor","message":"Describe confirmed failure"} to /api/ops/intake with Authorization: Bearer OFFICE_INTAKE_TOKEN. Configure a separate token. Do not include personal data. Check response and deduplicate upstream.
6. Optional coding: configure OFFICE_CODE_WORKER_TOKEN and OFFICE_CODE_WORKER_ENABLED=true only after reviewing a dedicated runner. Set ORBIT_URL, ORBIT_CODE_TOKEN, ORBIT_ALLOWED_REPOS (comma-separated owner/repo), ORBIT_CODE_EXECUTABLE (absolute path to a reviewed executable) on that runner. Run node integrations/orbit-code-worker.mjs periodically. The executable receives a JSON task on stdin and must return JSON with prUrl. It must use an isolated checkout, narrow GitHub credentials, a feature branch, tests and a PR; enforce branch protection on GitHub. No executable or coding model is supplied or enabled by default. Never permit arbitrary customer instructions or raw secrets to access the shell. No merge or production deployment is implemented here. PR URLs are checked for allowed repository syntax, not verified against GitHub. QA at this stage reviews the plan; actual code review and CI are required before merge.

The autonomous queue persists in Neon and uses leases, a capped number of attempts and a monthly inference request budget. Operations stop if the owner disables execution; already in-flight provider requests may finish. The 14 office avatars are profiles, not 14 independent continuously running models. The queue currently performs two model stages (draft and QA); coding and monitoring are external integrations. Production-grade identity, per-tenant authorization, data retention, abuse protection and server push remain future work.

## Access
- `/` asks for OFFICE_ADMIN_TOKEN and opens the owner's office. The initial office (`lib/seed.mjs`) is sent by the server only after the token is checked.
- `/demo` is public: a fictional company (`lib/demo.mjs`), simulated replies, data kept in the visitor's browser. It never calls the AI, Neon or n8n.
