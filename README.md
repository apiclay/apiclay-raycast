# ApiClay for Raycast

Search REST APIs, run 18 MCP tools and /v1/ REST endpoints for Monitors, Websets, Client Apps, and account pricing, and extract URLs in Raycast.

## Why Use ApiClay in Raycast

When you need to look up an API endpoint, test a quick request, scrape a webpage into clean Markdown, or grab a starter snippet, opening a browser and juggling tabs breaks your focus. ApiClay for Raycast puts the entire ApiClay gateway and catalog one keyboard shortcut away.

- **One API key for every API**: Search listings and call any route through `https://api.apiclay.com/v1/api/<vendor>/<path>` with one key.
- **Automatic refunds on failed calls**: Free trials run first, followed by active plans and credits, and failed API calls or failed URL extractions are refunded automatically.
- **Live browser rendering and HTML-to-Markdown extraction**: Extract 1 page (`GET`) or up to 20 pages at once (`POST` NDJSON) into Markdown, JSON, semantic trees, text, links, or `xhr_json`.
- **Browser-safe Client Apps**: Generate `@apiclay/web` snippets using a public App ID (`app_...`) so frontend apps never touch a secret API key or need a custom proxy backend.

## Key Features

- **Search APIs (`search-apis`)**: Live search across the ApiClay catalog via `/v1/mcp` (`apiclay_search_apis`), filter by datasource type, and drill into route schemas, parameters, and credit pricing (`apiclay_describe_api`).
- **Call API Route (`call-api`)**: Execute `GET`, `POST`, `PUT`, `PATCH`, or `DELETE` calls against `/v1/api/<vendor>/<path>` with JSON query params, headers, request body, and control headers (`X-ApiClay-Html`, `X-ApiClay-Html-Selector`, `X-ApiClay-Render`, `X-Proxy-Config`, `X-Request-ID`).
- **Extract URL (`extract-url`)**: Paste one URL for `GET /v1/api/apiclay/extract` or up to 20 newline-separated URLs for `POST /v1/api/apiclay/extract` batch NDJSON extraction, then copy the output or equivalent cURL command.
- **Generate Code Snippet (`generate-snippet`)**: Create and copy or paste cURL, JavaScript, TypeScript, Python, extract cURL, secret-free MCP config JSON, or `@apiclay/web` Client App snippets directly into your active app.
- **Manage Client Apps (`manage-client-apps`)**: List, create, add routes or `https://` web origins, pause/resume, adjust localhost/spend limits, run confirmed test calls as a Client App, and copy returned SDK `start_code` and `call_code` via all 5 Client App MCP tools (`apiclay_client_apps_list`, `apiclay_client_app_create`, `apiclay_client_app_add`, `apiclay_client_app_update`, and `apiclay_client_app_call`).
- **View Account Status & Pricing (`account-status`)**: Inspect your live ApiClay credit balance and spend summary (`GET /v1/account/status`) alongside live proxy, browser, and CAPTCHA fees (`GET /v1/pricing/catalog`).
- **Manage Monitors & Websets (`manage-monitors`)**: List, create, trigger immediate runs (`POST /v1/monitors/<id>/run`), inspect webhook delivery logs, delete Monitors, browse Websets (`/v1/websets*`) and Automations (`/v1/automations*`), and parse cURL, OpenAPI/Swagger, Postman, HAR, or Chrome Recorder specs into route drafts (`POST /v1/import`).
- **Full ApiClay REST and MCP Client (`src/lib/apiclay.ts`)**: Typed helpers covering all 18 hosted MCP tools (including `apiclay_monitor_*`, `apiclay_webset_*`, `apiclay_extract_url`, `apiclay_import_spec`, `apiclay_api_create`, and `X-ApiClay-Async`) and all ApiClay `/v1/` REST routes.

## Common Use Cases

1. **Webpage to Markdown in two seconds**: Run **Extract URL**, paste a docs page or article URL, pick `markdown` and `auto` render mode, and copy clean Markdown into Notes, Notion, or an AI prompt.
2. **Batch-extract up to 20 URLs**: Paste a list of product or pricing pages (one URL per line) and copy the structured `application/x-ndjson` output with per-URL status and fee reporting.
3. **Quickly inspect API routes and costs**: Run **Search APIs** to check route methods, required fields, trial counts, and credits per call before wiring an endpoint into your project.
4. **Paste ready-to-run snippets into any editor**: Use **Generate Code Snippet** to paste an `@apiclay/web`, cURL, TypeScript, Python, or MCP server config directly into your frontmost window.

## Quick Start and Installation

### Install from the Raycast Store

1. Open Raycast and run **Store**.
2. Search for **ApiClay** and press Enter to install.
3. Open **ApiClay** extension preferences and enter your personal buyer API key from [https://apiclay.com/dashboard/keys](https://apiclay.com/dashboard/keys).

### Preferences

| Preference | Type | Required | Default | Purpose |
|---|---|---|---|---|
| `ApiClay API Key` | Password | Yes | None | Buyer API key stored securely in Raycast Keychain. |
| `Gateway Base URL` | Text | No | `https://api.apiclay.com` | HTTPS ApiClay gateway origin. |
| `Default X-Proxy-Config (JSON)` | Text | No | `{"apiclay":"residential","country":"US","cap_bytes":2000000}` | Default proxy JSON sent on `/v1/api/apiclay/extract` requests. |
| `Default Public Client App ID (app_...)` | Text | No | Empty | Optional public App ID for `@apiclay/web` snippets (never enter a secret key). |

## Configuration and Working Examples

### Commands Overview

- **Search APIs**: Free discovery via `POST https://api.apiclay.com/v1/mcp` (`apiclay_search_apis` and `apiclay_describe_api`).
- **Call API Route**: Supports all 12 route `X-ApiClay-Html` formats (`json`, `raw`, `markdown`, `semantic_tree`, `text`, `links`, `assets`, `screenshot`, `screenshot_full`, `pdf`, `xhr_json`, `page_json`) plus optional `X-ApiClay-Html-Selector`, `X-ApiClay-Render`, `X-Proxy-Config`, and `X-Request-ID`.
- **Extract URL**: Supports the 7 extraction formats (`markdown`, `json`, `page_json`, `semantic_tree`, `text`, `links`, `xhr_json`) for single-URL `GET` or up to 20-URL `POST` NDJSON batches.
- **Generate Code Snippet**: Outputs snippets that read `APICLAY_API_KEY` from environment variables for server code, or a public `app_...` ID for `@apiclay/web` browser code.
- **Manage Client Apps**: Full Client App lifecycle over `/v1/mcp` with today's UTC usage metrics (`calls`, `errors`, `credits_spent`), instant pause/resume, and 1-click SDK snippet copy/paste.
- **View Account Status & Pricing**: Read-only account balance/spend (`GET /v1/account/status`) and proxy/fee catalog (`GET /v1/pricing/catalog`) with 1-click JSON copy.
- **Manage Monitors & Websets**: Switch between Monitors, Websets, and Automations, run confirmed monitor triggers (`POST /v1/monitors/<id>/run`), inspect deliveries, or import API specs via `POST /v1/import`.

### Example Extract cURL Generated by the Extension

```bash
curl -X GET 'https://api.apiclay.com/v1/api/apiclay/extract?url=https%3A%2F%2Fexample.com' \
  -H "Authorization: Bearer ${APICLAY_API_KEY}" \
  -H 'X-ApiClay-Html: markdown' \
  -H 'X-ApiClay-Render: auto' \
  -H 'X-Proxy-Config: {"apiclay":"residential","country":"US","cap_bytes":2000000}'
```

### Example `@apiclay/web` Snippet Generated by the Extension

```ts
// Browser-only ApiClay Client App snippet (use 'use client' in Next.js).
// Public App ID (app_...) only - never put a secret apiclay_* API key in frontend code.
import { ApiClay, ApiClayError } from "@apiclay/web";

ApiClay.start({
  "appId": "app_YOUR_WEB_ID"
});

try {
  const data = await ApiClay.call("recipes/search", {
    "q": "paneer"
  });
  console.log(data);
} catch (err) {
  if (err instanceof ApiClayError) {
    console.error(err.code, err.message, err.status, err.retryAfter);
  } else {
    throw err;
  }
}
```

## Security and Privacy

- **Encrypted preference storage**: The `apiKey` preference uses Raycast's `password` type so your buyer key is masked and stored encrypted in the OS keychain. Raycast connects with your personal buyer API key; ApiClay also offers OAuth 2.1 (`https://apiclay.com/.well-known/oauth-authorization-server` and `https://api.apiclay.com/.well-known/oauth-protected-resource`) for compatible CIMD or known MCP clients such as VS Code, Cursor, Claude, and ChatGPT, with every issued credential revocable in [Dashboard > API Keys](https://apiclay.com/dashboard/keys).
- **Privacy disclosure**: See [PRIVACY.md](PRIVACY.md) for details on MCP and gateway upstream API forwarding.
- **No secrets in generated snippets**: Server snippets reference `APICLAY_API_KEY` from environment variables; MCP configs use `${env:APICLAY_API_KEY}`; `@apiclay/web` snippets strictly validate `^app_[A-Za-z0-9_-]{1,60}$` and reject `apiclay_*` secret keys.
- **Confirmation before billed actions**: Both **Call API Route** and **Extract URL** display a Raycast `confirmAlert` dialog before executing any billed call.
- **Request validation**: Vendor names, route paths, target URLs, CSS selectors (256-byte cap), proxy configs, and headers are validated to block path traversal and CRLF header injection.

## FAQ

### Does searching APIs in Raycast use my credits?

No. **Search APIs** and inspecting route schemas call `apiclay_search_apis` and `apiclay_describe_api` over `/v1/mcp`, which are free.

### How do I extract multiple URLs at once?

Open **Extract URL** and paste up to 20 URLs in the **URL(s)** text area, one URL per line. The extension automatically switches to `POST /v1/api/apiclay/extract` and renders each NDJSON line with its status and result.

### Where do I get an `X-Proxy-Config` value?

The default `{"apiclay":"residential","country":"US","cap_bytes":2000000}` uses ApiClay's metered residential proxy pool (you only pay for bytes used on successful calls, up to `cap_bytes`). You can also substitute your own proxy JSON: `{"hostname":"host:port","username":"","password":""}`.

### What does `X-Request-ID` do?

Passing an `X-Request-ID` header lets you safely retry a gateway or extract request without being charged twice if the first attempt already completed.

### Can I see how much an extraction cost?

Yes. The **Extract URL** result view displays response billing headers (`X-ApiClay-Extract-Cost`, `X-ApiClay-Browser-Fee`, `X-ApiClay-Proxy-Fee`, and `X-ApiClay-Data-Bytes`) whenever returned by the gateway.

## Local Development and Testing

Requires Node.js 22.22.2+ and Raycast on macOS or Windows.

```bash
# Install the exact versions from package-lock.json
npm ci

# Run unit tests for src/lib/apiclay.ts and manifest validation (no network required)
npm test

# Start Raycast extension in development mode
npm run dev

# Lint and build for production
npm run lint
npm run build
```

## Resources and License

- Website: [https://apiclay.com](https://apiclay.com)
- API Marketplace: [https://apiclay.com/discover](https://apiclay.com/discover)
- API Keys Dashboard: [https://apiclay.com/dashboard/keys](https://apiclay.com/dashboard/keys)
- Client Apps Dashboard: [https://apiclay.com/dashboard/client-apps](https://apiclay.com/dashboard/client-apps)
- Hosted MCP Server Guide: [https://apiclay.com/solutions/mcp-server](https://apiclay.com/solutions/mcp-server)
- LLM Documentation Index: [https://apiclay.com/llms.txt](https://apiclay.com/llms.txt)
- Privacy Policy: [PRIVACY.md](PRIVACY.md) and [https://apiclay.com/privacy](https://apiclay.com/privacy)
- Terms of Service: [https://apiclay.com/terms](https://apiclay.com/terms)
- Contact and Support: [hello@apiclay.com](mailto:hello@apiclay.com) and [https://apiclay.com/contact](https://apiclay.com/contact)

Maintained by **ApiClay Team**. Licensed under the [MIT License](LICENSE).
