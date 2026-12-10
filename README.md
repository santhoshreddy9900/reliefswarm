# ReliefSwarm — TanStack Start

A full-stack [TanStack Start](https://tanstack.com/start) app (React 19, plain JavaScript) using Base44 for authentication, data, and AI services. It can be hosted by Base44 or deployed to Vercel.

## What is in the starter

| Route | File |
| --- | --- |
| `/` | `src/routes/index.jsx` — a placeholder home page, replaced by the app's own |

## Run locally

```bash
npm ci
base44 login   # one-time per machine
base44 link    # one-time per clone
base44 dev     # local backend + app together
```

## Build and publish on Base44

```bash
npm run build         # -> dist/client (assets) + dist/server (the Worker)
base44 deploy         # or publish from the Base44 builder
```

The regular build uses the [Cloudflare Vite plugin](https://developers.cloudflare.com/workers/vite-plugin/) and emits the Worker Base44 publishes. There is no `index.html`: the HTML document is rendered on the server from `src/routes/__root.jsx`.

## Deploy on Vercel

Connect this GitHub repository to Vercel and use the default install and build commands (`npm install` and `npm run build`). Vercel's build environment selects the Nitro Vercel preset automatically; local/Base44 builds keep using Cloudflare.

Set these environment variables in the Vercel project for Production, Preview, and Development:

| Variable | Value |
| --- | --- |
| `VITE_BASE44_APP_ID` | The app ID from the Base44 app editor URL |
| `VITE_BASE44_BACKEND_URL` | `https://base44.app` |
| `VITE_BASE44_APP_BASE_URL` | The published Base44 app URL, such as `https://your-app.base44.app` |

These are public app configuration values, not secrets. The Vercel build fails early if any are missing. Add your Vercel production and preview domains to the Base44 app's allowed authentication/redirect origins and OAuth provider settings.

The AI Command Centre's `runSwarmAgent` operation runs as a Base44 backend function because service-role data access and the Base44 AI gateway are only available there. Link this repository to the correct Base44 app, then deploy that function separately:

```bash
base44 login
base44 link
base44 functions deploy runSwarmAgent
```

Deploy the function before using the AI Command Centre on Vercel. Vercel deploys the frontend and SSR server; Base44 continues to provide auth, entities, and the privileged AI operation.

## How the pieces fit

- **Pages** are files in `src/routes/`. A route's `loader` runs on the server for a document request and in the browser for a client navigation; `Route.useLoaderData()` gives the component the resolved data.
- **Server functions** in the TanStack app run through `src/start.js` and receive the visitor's token. The swarm's privileged operation is a Base44 backend function under `base44/functions/`; it authenticates the visitor before using service-role data access and the AI gateway, so it remains available when the frontend is hosted on Vercel.
- **Secrets** are read in server code with `import { secrets } from "base44:runtime"` → `secrets.get("NAME")`, inside a handler. Never `process.env`.
- **Server routes** (`src/routes/api/*.js`) are raw HTTP endpoints for URLs something other than the app's own code requests (webhooks, downloads, feeds); the app's pages call server functions. Routes for callers without a Base44 login go under `src/routes/api/public-routes/`, the only prefix a Private app leaves open; one whose caller can prove itself (webhook, signed link) checks it with `verifyCaller` from `src/lib/auth-middleware.js`. `src/start.js` runs every request through `base44RequestMiddleware`, so their `server.handlers` receive the same `context.getBase44()` (`({ request, params, context }) => …`).
- **Server-only code** lives in `*.server.js` files (TanStack refuses to bundle them for the browser).
- **Auth** is resolved client-side after hydration (`useAuth()`); the server is anonymous on a document request, so give per-user pages `ssr: false`.
- **Sign-in and gated pages** are not wired in the starter: `src/components/auth/` holds the pages (login, register, password reset, MCP consent) and a login gate for `src/routes/_authed/`, to add when the app needs them. See **Adding Authentication** in `AGENTS.md`.
- **AI**: TanStack AI is installed and runs on the Base44 AI gateway, with no API key and usage billed to the app's AI credits. `gatewayModel(context.getBase44())` in `src/lib/ai.server.js` builds the adapter; `AGENTS.md` has a streaming chat example (a server function plus `useChat`).
- **Caching**: the platform caches only what a route opts into via `headers()` (`Cache-Control: public, s-maxage=…`). Everything else is served fresh.
