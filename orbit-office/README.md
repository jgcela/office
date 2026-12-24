# Orbit Office — MVP
A browser-based virtual office built with Next.js (App Router), React, Neon and an optional n8n/AI adapter. Original CSS isometric artwork. The old local office is independent.

## Start
Node 22+ is recommended. Run `npm ci`, `npm test`, `npm run dev` and open http://localhost:3000. Production: `npm run build && npm start`.

## What is working
- Company-scoped agents, tasks, conversations, notes and activity.
- Configurable employee role, instructions, color and pause state.
- Isometric desks, live task-dependent status, task board, review by a second agent and explicit human approval.
- Browser persistence; simulated responses always marked SIMULACIÓN.
- Optional owner-only Neon storage with manual load/save and optimistic version checks. No account/user management yet.
- Owner-token protected server API that runs a task, chat or review against a configured n8n webhook or OpenAI-compatible endpoint. Only explicit interactive requests; no autonomous jobs, external tool access, budgets or retries configured by default.

## Vercel / Neon
Import the repository and select the application directory (if nested). Use Next.js framework. Configure the server-only environment variables in .env.example. Never expose the database connection string or provider API key via NEXT_PUBLIC variables. Set a long random OFFICE_ADMIN_TOKEN. With DATABASE_URL configured, visit Settings > Connect/load to create the table, then Save in Neon. Use a dedicated database/project. This is a single-owner MVP, not a multi-user SaaS; company separation is app-level, not an independent tenant security boundary. Do not use real sensitive data or share the administrator token with users. Configure Vercel access protection before private use. Browser storage is not encrypted.

## n8n
Create a POST webhook protected by header auth; use Authorization: Bearer YOUR_TOKEN. Set its production HTTPS URL as N8N_WEBHOOK_URL and matching token as N8N_WEBHOOK_TOKEN. The workflow receives:
```json
{"mode":"task","company":"company-id","agent":{"id":"agent-id","name":"Alex","role":"Development","prompt":"Instructions","memory":[],"messages":[]},"input":"Task or message"}
```
Route mode (task/chat/review) to a model or your existing workflow; return JSON `{"output":"Result text"}` within 50 seconds. Test with non-sensitive inputs first; only grant narrow tools and enforce approvals in n8n before external changes. Avoid long workflows in the synchronous request. A queue/worker/callback system is a next step. If n8n URL is configured it takes precedence.

Alternatively configure AI_BASE_URL (e.g. an OpenAI-compatible HTTPS /v1 base), AI_API_KEY and AI_MODEL. Set spending limits at your provider before enabling live mode. Do not activate paid inference without approval.

## Limitations
No background job queue, no real time server push across browsers, no agent-to-agent orchestration beyond review, no multi-user auth. LocalStorage is the default, Neon synchronization is manual. Mode defaults to demo on refresh. A failed or interrupted task can be re-executed. Opening a newer remote revision replaces local data. Review is advisory and requires you to approve.

## Orbit Studio 3D (v2)
The office now uses Three.js procedural 3D geometry with physically lit desks, animated workers, raycast selection, drag/zoom, focus, auto-orbit and full-screen view. No external asset downloads or licenses are required. WebGL fallback keeps agent selection available. Eight software-product profiles are included in new Famitenly workspaces. Existing default role/prompt combinations are migrated without losing agent IDs, existing tasks or messages; custom profiles are preserved.

## St Mary School office (data v3)
A third workspace with eight school-communications agents and seven starter tasks, defined in `lib/stmary.mjs`. Existing browser or Neon data is migrated by appending this company; other companies are unchanged. This repository is public: keep staff names, family or student data and internal matters out of that file.
