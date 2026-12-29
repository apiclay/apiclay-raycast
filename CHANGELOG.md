# ApiClay Changelog

## [Account Status, Pricing, Monitors, Websets, and Spec Import] - {PR_MERGE_DATE}

- Added **View Account Status & Pricing** (`account-status`) backed by `GET /v1/account/status` and `GET /v1/pricing/catalog`.
- Added **Manage Monitors & Websets** (`manage-monitors`) for listing, creating, triggering (`POST /v1/monitors/<id>/run`), inspecting deliveries, deleting Monitors, viewing Websets and Automations, and parsing API specs (`POST /v1/import`).
- Expanded `src/lib/apiclay.ts` to cover all 18 hosted ApiClay MCP tools and all ApiClay `/v1/` REST API endpoints, guarded optional `call_code` and `calls` fields, and aligned client validation with server-authoritative validation.

## [Add Client Apps Management and Full MCP Toolset] - {PR_MERGE_DATE}

- Added the **Manage Client Apps** command to list, create, update, pause/resume, test-call, and copy SDK `start_code` and `call_code` for ApiClay Client Apps via `/v1/mcp`.
- Added cross-platform support (`macOS` and `Windows`) and setup guidance (`help.md`).

## [Initial Version] - {PR_MERGE_DATE}

- Added **Search APIs**, **Call API Route**, **Extract URL** (single GET and up to 20-URL POST NDJSON batch), and **Generate Code Snippet** commands.
