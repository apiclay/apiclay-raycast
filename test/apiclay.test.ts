import test from "node:test";
import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

import {
  ApiClayClient,
  ApiClayError,
  DEFAULT_BASE_URL,
  DEFAULT_PROXY_CONFIG,
  HTML_OUTPUT_FORMATS,
  MCP_PROTOCOL_VERSION,
  MCP_TOOL_NAMES,
  WAIT_UNTIL_MODES,
  attachOwnProxyIfHostMatches,
  buildControlHeaders,
  buildExtractUrl,
  buildGatewayUrl,
  classifyResourceStatusTone,
  extractWebsetCounts,
  formatBatchExtractMarkdown,
  formatClientAppDetailMarkdown,
  formatDescribeMarkdown,
  formatGatewayResultMarkdown,
  formatUnixTimestampsDeep,
  generateClientAppSnippet,
  generateCurlSnippet,
  generateExtractCurlSnippet,
  generateJavaScriptSnippet,
  generateMcpConfigJson,
  generatePythonSnippet,
  generateWebhookSecret,
  isNotFoundError,
  isTextContentType,
  normalizeRoutePath,
  normalizeStartDate,
  ownProxyFromPreferences,
  parseClientAppRoutesText,
  parseJsonObjectInput,
  parseJsonValueInput,
  parseStringListInput,
  validateBaseUrl,
  validateBridgeId,
  validateClientAppId,
  validateClientAppVendor,
  validateImportKind,
  validateOwnProxyHostname,
  validateRequestId,
  validateVendor,
  validateWaitUntil,
  validateWebOrigin,
} from "../src/lib/apiclay.ts";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

function mockJson(body: unknown, status = 200, headers: Record<string, string> = {}): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json", ...headers },
  });
}

test("validates baseUrl, vendor, route path, and JSON object inputs safely", () => {
  assert.equal(validateBaseUrl("https://api.apiclay.com/"), "https://api.apiclay.com");
  assert.throws(() => validateBaseUrl("http://api.apiclay.com"), ApiClayError);
  assert.throws(() => validateBaseUrl("https://user:secret@api.apiclay.com"), ApiClayError);

  assert.equal(validateVendor("acme_api-1.0"), "acme_api-1.0");
  assert.throws(() => validateVendor("../escape"), ApiClayError);
  assert.throws(() => validateVendor("foo/bar"), ApiClayError);

  assert.equal(normalizeRoutePath("/v1/search/new york/"), "v1/search/new%20york");
  assert.throws(() => normalizeRoutePath("../admin"), ApiClayError);
  assert.throws(() => normalizeRoutePath("v1/%2e%2e/secret"), ApiClayError);
  assert.throws(() => normalizeRoutePath("https://evil.example/x"), ApiClayError);
  assert.throws(() => normalizeRoutePath("items?a=1"), ApiClayError);

  assert.deepEqual(parseJsonObjectInput('{"q":"coffee"}', "Query"), { q: "coffee" });
  assert.equal(parseJsonObjectInput("   ", "Query"), undefined);
  assert.throws(() => parseJsonObjectInput("[1,2]", "Query"), ApiClayError);
});

test("builds gateway URLs, extract URLs, and ApiClay control headers accurately", () => {
  assert.equal(
    buildGatewayUrl(DEFAULT_BASE_URL, "weather", "/forecast", { city: "Austin", days: 7 }),
    "https://api.apiclay.com/v1/api/weather/forecast?city=Austin&days=7"
  );
  assert.equal(
    buildExtractUrl(DEFAULT_BASE_URL, "https://example.com/news?p=1"),
    "https://api.apiclay.com/v1/api/apiclay/extract?url=https%3A%2F%2Fexample.com%2Fnews%3Fp%3D1"
  );

  const headers = buildControlHeaders({
    htmlFormat: "markdown",
    htmlSelector: "article.main",
    renderMode: "auto",
    proxyConfig: DEFAULT_PROXY_CONFIG,
    requestId: "ray-req-1",
  });
  assert.equal(headers["X-ApiClay-Html"], "markdown");
  assert.equal(headers["X-ApiClay-Html-Selector"], "article.main");
  assert.equal(headers["X-ApiClay-Render"], "auto");
  assert.equal(headers["X-Proxy-Config"], DEFAULT_PROXY_CONFIG);
  assert.equal(headers["X-Request-ID"], "ray-req-1");

  assert.throws(() => buildControlHeaders({ requestId: "bad\r\nX-Inject: 1" }), ApiClayError);
  assert.throws(() => buildControlHeaders({ htmlSelector: "main\nX-Evil: 1" }), ApiClayError);
  assert.throws(() => buildControlHeaders({ proxyConfig: "not-json" }), ApiClayError);

  const future = buildControlHeaders({
    htmlFormat: "dom_v2",
    htmlSelector: "a".repeat(300),
    renderMode: "hybrid",
    waitUntil: "networkidle3",
    proxyConfig: { apiclay: "satellite" },
    requestId: "ray/req " + "x".repeat(140),
    asyncMode: true,
  }, "extract");
  assert.equal(future["X-ApiClay-Html"], "dom_v2");
  assert.equal(future["X-ApiClay-Render"], "hybrid");
  assert.equal(future["X-ApiClay-Wait-Until"], "networkidle3");
  assert.equal(future["X-ApiClay-Html-Selector"].length, 300);
  assert.equal(future["X-ApiClay-Async"], "true");
});

test("ApiClayClient handles MCP search/describe, gateway callRoute, GET extract, and POST batch NDJSON", async () => {
  const recorded: Array<{ url: string; method: string; headers: Record<string, string>; body?: string }> = [];

  const client = new ApiClayClient({
    apiKey: "apiclay_raycast_test",
    fetchImpl: async (input, init) => {
      const url = String(input);
      const method = String(init?.method ?? "GET");
      const headers = (init?.headers ?? {}) as Record<string, string>;
      const body = init?.body ? String(init.body) : undefined;
      recorded.push({ url, method, headers, body });

      if (url === "https://api.apiclay.com/v1/mcp") {
        const rpc = JSON.parse(body ?? "{}") as {
          id: number;
          method: string;
          params?: { name?: string };
        };
        if (rpc.params?.name === "apiclay_search_apis") {
          return mockJson({
            jsonrpc: "2.0",
            id: rpc.id,
            result: {
              structuredContent: {
                query: "jobs",
                count: 1,
                results: [
                  {
                    vendor: "jobfeed",
                    title: "Job Feed API",
                    datasource_type: "custom_http_api",
                    visibility: "public",
                    tags: ["jobs"],
                    pricing: { cost_per_request: 0.001, credits_per_call: 0.001, trial_requests: 5 },
                    route_count: 1,
                  },
                ],
                billing_note: "Failed calls are refunded.",
              },
              isError: false,
            },
          });
        }
        if (rpc.params?.name === "apiclay_describe_api") {
          return mockJson({
            jsonrpc: "2.0",
            id: rpc.id,
            result: {
              structuredContent: {
                vendor: "jobfeed",
                title: "Job Feed API",
                tags: ["jobs"],
                datasource_type: "custom_http_api",
                visibility: "public",
                pricing: { cost_per_request: 0.001, credits_per_call: 0.001, trial_requests: 5 },
                call_path_prefix: "/v1/api/jobfeed/",
                routes: [
                  {
                    kind: "custom_http",
                    method: "GET",
                    path: "/listings",
                    example: { vendor: "jobfeed", path: "listings", method: "GET" },
                  },
                ],
                notes: ["Use trial first."],
              },
              isError: false,
            },
          });
        }
      }

      if (url.startsWith("https://api.apiclay.com/v1/api/apiclay/extract") && method === "GET") {
        return new Response("# Article\nHello", {
          status: 200,
          headers: {
            "Content-Type": "text/markdown",
            "X-ApiClay-Extract-Cost": "0.002",
            "X-ApiClay-Proxy-Fee": "0.0001",
            "X-ApiClay-Data-Bytes": "8192",
          },
        });
      }

      if (url === "https://api.apiclay.com/v1/api/apiclay/extract" && method === "POST") {
        return new Response(
          [
            JSON.stringify({ index: 0, url: "https://one.example", status: 200, result: "# One", charged: true }),
            JSON.stringify({ index: 1, url: "https://two.example", status: 502, error: "BLOCKED", charged: false }),
          ].join("\n"),
          { status: 200, headers: { "Content-Type": "application/x-ndjson" } }
        );
      }

      return mockJson({ jobs: [{ id: 1, title: "Engineer" }] });
    },
  });

  const search = await client.searchApis({ query: "jobs", limit: 10 });
  assert.equal(search.count, 1);
  assert.equal(search.results[0].vendor, "jobfeed");

  const desc = await client.describeApi("jobfeed");
  assert.match(formatDescribeMarkdown(desc), /Job Feed API/);
  assert.equal(recorded[0].headers["MCP-Protocol-Version"], MCP_PROTOCOL_VERSION);

  const routeRes = await client.callRoute<{ jobs: Array<{ id: number }> }>({
    vendor: "jobfeed",
    path: "/listings",
    method: "GET",
    query: { remote: true },
  });
  assert.equal(routeRes.data.jobs[0].id, 1);
  assert.match(formatGatewayResultMarkdown(routeRes, "GET /v1/api/jobfeed/listings"), /HTTP 200/);

  const extractRes = await client.extractUrl<string>({
    url: "https://example.com/post",
    htmlFormat: "markdown",
    renderMode: "auto",
    proxyConfig: DEFAULT_PROXY_CONFIG,
  });
  assert.equal(extractRes.billing.extractCost, "0.002");
  assert.equal(extractRes.billing.dataBytes, "8192");

  const batch = await client.extractBatch({
    urls: ["https://one.example", "https://two.example"],
    proxy: DEFAULT_PROXY_CONFIG,
    outputMode: "markdown",
  });
  assert.equal(batch.lines.length, 2);
  assert.match(formatBatchExtractMarkdown(batch.lines), /Batch Extract \(2 URLs\)/);

  // Forward-compatible: >20 URLs and future proxy pool pass through to fetch
  const largeBatch = await client.extractBatch({
    urls: Array.from({ length: 25 }, (_, i) => `https://example.com/${i}`),
    proxy: { apiclay: "satellite" },
  });
  assert.equal(largeBatch.lines.length, 2);
});

test("snippet generators enforce public App ID for @apiclay/web and keep secrets out", () => {
  assert.throws(() => validateClientAppId("apiclay_secret_abc"), ApiClayError);
  assert.equal(validateClientAppId("app_a"), "app_a");
  assert.equal(validateClientAppId(`app_${"x".repeat(80)}`), `app_${"x".repeat(80)}`);
  assert.equal(validateClientAppId("app_web_demo"), "app_web_demo");

  const clientApp = generateClientAppSnippet({
    appId: "app_web_demo",
    vendor: "recipes",
    path: "search",
    params: { q: "paneer" },
  });
  assert.match(clientApp, /import \{ ApiClay, ApiClayError \} from "@apiclay\/web";/);
  assert.match(clientApp, /ApiClay\.start\(/);
  assert.match(clientApp, /ApiClay\.call\("recipes\/search"/);

  const curl = generateCurlSnippet({ vendor: "recipes", path: "search", query: { q: "paneer" } });
  assert.match(curl, /Authorization: Bearer \$\{APICLAY_API_KEY\}/);

  const extractCurl = generateExtractCurlSnippet({ url: "https://example.com", htmlFormat: "markdown" });
  assert.match(extractCurl, /\/v1\/api\/apiclay\/extract\?url=https%3A%2F%2Fexample\.com/);
  assert.match(extractCurl, /X-Proxy-Config:/);

  const ts = generateJavaScriptSnippet({ vendor: "recipes", path: "search" }, true);
  assert.match(ts, /process\.env\.APICLAY_API_KEY/);

  const py = generatePythonSnippet({ vendor: "recipes", path: "search" });
  assert.match(py, /os\.environ\["APICLAY_API_KEY"\]/);

  const mcp = JSON.parse(generateMcpConfigJson()) as {
    mcpServers: { apiclay: { url: string; headers: { Authorization: string } } };
  };
  assert.equal(mcp.mcpServers.apiclay.url, "https://api.apiclay.com/v1/mcp");
  assert.equal(mcp.mcpServers.apiclay.headers.Authorization, "Bearer ${env:APICLAY_API_KEY}");
});

test("Client Apps MCP tools cover list, detail, create, add, update, callAsClientApp, and callApiViaMcp", async () => {
  const seen: Array<{ name: string; args: Record<string, unknown> }> = [];
  const client = new ApiClayClient({
    apiKey: "apiclay_raycast_client_apps",
    fetchImpl: async (_input, init) => {
      const rpc = JSON.parse(String(init?.body ?? "{}")) as {
        id: number;
        params: { name: string; arguments: Record<string, unknown> };
      };
      seen.push({ name: rpc.params.name, args: rpc.params.arguments });

      if (rpc.params.name === "apiclay_client_apps_list") {
        if (rpc.params.arguments.app_id) {
          return mockJson({
            jsonrpc: "2.0",
            id: rpc.id,
            result: {
              structuredContent: {
                app: {
                  app_id: "app_ray123",
                  name: "Raycast Demo",
                  platform: "web",
                  paused: false,
                  routes: [{ vendor: "recipes", method: "GET", path: "/search" }],
                  web_origins: ["https://demo.example.com"],
                  local_calls_per_hour: 300,
                },
                sdks: [
                  {
                    sdk: "@apiclay/web",
                    install: "npm install @apiclay/web",
                    start_code: 'ApiClay.start({ appId: "app_ray123" });',
                    call_code: 'await ApiClay.call("recipes/search", {});',
                  },
                ],
                calls: [{ call: "recipes/search", method: "GET" }],
                today: { calls: 7, errors: 1, credits_spent: 0.014 },
                credits_left: 25,
              },
              isError: false,
            },
          });
        }
        return mockJson({
          jsonrpc: "2.0",
          id: rpc.id,
          result: {
            structuredContent: {
              apps: [{ app_id: "app_ray123", name: "Raycast Demo", platform: "web", paused: false }],
              credits_left: 25,
            },
            isError: false,
          },
        });
      }

      if (rpc.params.name === "apiclay_client_app_create") {
        return mockJson({
          jsonrpc: "2.0",
          id: rpc.id,
          result: {
            structuredContent: {
              app_id: "app_created42",
              sdks: [
                {
                  sdk: "@apiclay/web",
                  install: "npm install @apiclay/web",
                  start_code: 'ApiClay.start({ appId: "app_created42" });',
                  call_code: 'await ApiClay.call("recipes/search", {});',
                },
              ],
              calls: [{ call: "recipes/search", method: "GET" }],
            },
            isError: false,
          },
        });
      }

      if (rpc.params.name === "apiclay_client_app_add" || rpc.params.name === "apiclay_client_app_update") {
        return mockJson({
          jsonrpc: "2.0",
          id: rpc.id,
          result: {
            structuredContent: {
              app: { app_id: "app_created42", name: "Raycast Demo", platform: "web", paused: true },
            },
            isError: false,
          },
        });
      }

      return mockJson({
        jsonrpc: "2.0",
        id: rpc.id,
        result: {
          structuredContent: { status: 200, body: { ok: true } },
          isError: false,
        },
      });
    },
  });

  const list = await client.listClientApps();
  assert.equal(list.apps?.length, 1);

  const detail = await client.listClientApps({ app_id: "app_ray123" });
  assert.match(formatClientAppDetailMarkdown(detail), /@apiclay\/web/);

  const parsedRoutes = parseClientAppRoutesText("GET recipes/users/{id}\nPOST recipes/save");
  assert.equal(parsedRoutes.length, 2);

  const created = await client.createClientApp({
    name: "Raycast Demo",
    platform: "web",
    routes: parsedRoutes,
    web_origins: ["https://demo.example.com/"],
  });
  assert.equal(created.app_id, "app_created42");
  assert.match(String(seen[2].args.request_id), /^[A-Za-z0-9_-]{8,64}$/);
  assert.deepEqual(seen[2].args.routes, [
    { vendor: "recipes", method: "GET", path: "/users/{id}" },
    { vendor: "recipes", method: "POST", path: "/save" },
  ]);

  await client.addClientAppRoutes({ app_id: "app_created42", web_origins: ["https://app.example.com"] });
  const updated = await client.updateClientApp({ app_id: "app_created42", paused: true, local_calls_per_hour: 250 });
  assert.equal(updated.app.paused, true);

  const appCall = await client.callAsClientApp({
    app_id: "app_created42",
    vendor: "recipes",
    path: "search",
    method: "GET",
    query: { q: "paneer", limit: 15, spicy: true, empty: null },
  });
  assert.equal(appCall.status, 200);
  assert.equal("headers" in seen[5].args, false);
  assert.deepEqual(seen[5].args.query, { q: "paneer", limit: "15", spicy: "true" });

  const directMcpCall = await client.callApiViaMcp({
    vendor: "recipes",
    path: "search",
    method: "POST",
    query: { page: 3, active: false },
    headers: { "X-ApiClay-Html": "markdown" },
    body: { filter: "veg" },
  });
  assert.equal(directMcpCall.status, 200);
  assert.deepEqual(seen[6].args.query, { page: "3", active: "false" });
  assert.deepEqual(seen[6].args.body, { filter: "veg" });

  await assert.rejects(
    () => client.callAsClientApp({ app_id: "app_created42", vendor: "recipes", path: "save", method: "POST", body: [1, 2] }),
    (err: unknown) => err instanceof ApiClayError && err.code === "INVALID_BODY"
  );
  await assert.rejects(
    () => client.callApiViaMcp({ vendor: "recipes", path: "save", method: "POST", body: 42 }),
    (err: unknown) => err instanceof ApiClayError && err.code === "INVALID_BODY"
  );
  await assert.rejects(
    () =>
      client.callAsClientApp({
        app_id: "app_created42",
        vendor: "recipes",
        path: "search",
        query: { bad: ["array"] as unknown as string },
      }),
    (err: unknown) => err instanceof ApiClayError && err.code === "INVALID_QUERY"
  );

  assert.throws(() => validateWebOrigin("https://example.com\r\nX-Evil: 1"), ApiClayError);
  assert.throws(() => validateWebOrigin("   "), ApiClayError);
  await assert.rejects(() => client.updateClientApp({ app_id: "app_created42" }), ApiClayError);
});

test("Raycast package.json manifest meets Store standards and declares all 7 commands", () => {
  const rootDir = path.resolve(__dirname, "..");
  const pkg = JSON.parse(readFileSync(path.join(rootDir, "package.json"), "utf8")) as {
    icon: string;
    author: string;
    license: string;
    bugs: { url: string; email: string };
    platforms: string[];
    categories: string[];
    keywords: string[];
    preferences: Array<{ name: string; type: string; required?: boolean }>;
    commands: Array<{ name: string; mode: string; keywords?: string[] }>;
  };

  assert.equal(pkg.author, "apiclay");
  assert.equal(pkg.license, "MIT");
  assert.equal(pkg.bugs.email, "hello@apiclay.com");
  assert.ok(pkg.platforms.includes("macOS"));
  assert.ok(pkg.categories.includes("Developer Tools"));
  assert.ok(pkg.keywords.length >= 5);
  assert.ok(existsSync(path.join(rootDir, "LICENSE")));
  assert.ok(existsSync(path.join(rootDir, "CHANGELOG.md")));
  assert.ok(existsSync(path.join(rootDir, "PRIVACY.md")));
  assert.ok(existsSync(path.join(rootDir, "help.md")));
  const privacy = readFileSync(path.join(rootDir, "PRIVACY.md"), "utf8");
  assert.match(privacy, /hello@apiclay\.com/);
  assert.match(privacy, /https:\/\/apiclay\.com\/privacy/);

  const apiKeyPref = pkg.preferences.find((p) => p.name === "apiKey");
  assert.ok(apiKeyPref, "apiKey preference missing");
  assert.equal(apiKeyPref.type, "password");
  assert.equal(apiKeyPref.required, true);

  const proxyPassPref = pkg.preferences.find((p) => p.name === "proxyPassword");
  assert.ok(proxyPassPref, "proxyPassword preference missing");
  assert.equal(proxyPassPref.type, "password");
  assert.equal(pkg.preferences[pkg.preferences.length - 1].name, "baseUrl");

  assert.ok(existsSync(path.join(rootDir, "assets", pkg.icon)), `assets/${pkg.icon} missing`);

  const expectedCommands = [
    "search-apis",
    "call-api",
    "extract-url",
    "generate-snippet",
    "manage-client-apps",
    "account-status",
    "manage-monitors",
  ];
  for (const cmd of expectedCommands) {
    assert.ok(pkg.commands.some((c) => c.name === cmd), `Missing command in manifest: ${cmd}`);
    assert.ok(existsSync(path.join(rootDir, "src", `${cmd}.tsx`)), `Missing source file: src/${cmd}.tsx`);
  }
});

test("forward-compatibility, safety guards, and optional call_code handling in Raycast client", async () => {
  // 1. URL & header safety guards hold
  assert.throws(() => validateVendor("../admin"), ApiClayError);
  assert.throws(() => validateBridgeId("../balance"), ApiClayError);
  assert.throws(() => validateBridgeId("id%2fescape"), ApiClayError);
  assert.throws(() => normalizeRoutePath("v1/%2e%2e/secret"), ApiClayError);
  assert.throws(() => validateRequestId("bad\r\nX-Inject: 1"), ApiClayError);
  assert.throws(() => validateWaitUntil("load\r\nX-Inject: 1"), ApiClayError);

  // 2. Secret-key leak guard holds
  assert.throws(
    () => validateClientAppId("apiclay_live_secret"),
    (err: unknown) => err instanceof ApiClayError && err.code === "SECRET_KEY_IN_CLIENT_APP"
  );

  // 3. Future server enums, caps, slugs, and IDs pass straight through
  assert.equal(validateClientAppVendor("a"), "a");
  assert.equal(validateClientAppVendor("acme.v2"), "acme.v2");
  assert.equal(validateBridgeId("mon-123_future"), "mon-123_future");
  assert.equal(validateImportKind("graphql"), "graphql");
  assert.equal(validateImportKind("live_url"), "live_url");
  assert.equal(validateWaitUntil("networkidle3"), "networkidle3");

  const capturedHeaders: Record<string, string>[] = [];
  const client = new ApiClayClient({
    apiKey: "apiclay_raycast_fwd",
    fetchImpl: async (input, init) => {
      const url = String(input);
      capturedHeaders.push((init?.headers ?? {}) as Record<string, string>);
      if (url.endsWith("/v1/import")) {
        return mockJson({ error: "UNSUPPORTED_KIND", message: "live_url not allowed" }, 400);
      }
      if (url.endsWith("/v1/mcp")) {
        const rpc = JSON.parse(String(init?.body ?? "{}")) as {
          id: number;
          params: { name: string; arguments: Record<string, unknown> };
        };
        if (rpc.params.name === "apiclay_client_app_call" && rpc.params.arguments.vendor === "apiclay") {
          return mockJson({
            jsonrpc: "2.0",
            id: rpc.id,
            result: {
              isError: true,
              structuredContent: { error: { code: "ROUTE_NOT_ALLOWED_IN_APPS", message: "apiclay disallowed" } },
            },
          });
        }
        return mockJson({
          jsonrpc: "2.0",
          id: rpc.id,
          result: { structuredContent: { count: 0, results: [], billing_note: "", app_id: "app_fwd1" }, isError: false },
        });
      }
      return mockJson({ ok: true });
    },
  });

  // Spoofed Authorization/Token/Host/Cookie headers stripped on callRoute
  await client.callRoute({
    vendor: "acme",
    path: "/items",
    headers: { Authorization: "Bearer spoof", Token: "spoof", Host: "evil.test", Cookie: "sid=1", "X-Safe": "ok" },
  });
  assert.equal(capturedHeaders[0]["Authorization"], "Bearer apiclay_raycast_fwd");
  assert.equal(capturedHeaders[0]["Token"], undefined);
  assert.equal(capturedHeaders[0]["Host"], undefined);
  assert.equal(capturedHeaders[0]["Cookie"], undefined);
  assert.equal(capturedHeaders[0]["X-Safe"], "ok");

  // Future datasource, limit > 50, proxy "satellite", >20 URLs, >200 routes, >50 origins, >10000 local limit, future export pass through
  await client.searchApis({ query: "analytics", datasource_type: "clickhouse", limit: 100 });
  await client.searchCatalogRest({ q: "analytics", datasource_type: "clickhouse", limit: 100 });
  await client.extractUrlViaMcp({
    urls: Array.from({ length: 25 }, (_, i) => `https://example.com/${i}`),
    format: "dom_v2",
    render: "hybrid",
    proxy_type: "satellite",
  });
  await client.createClientApp({
    name: "N".repeat(120),
    platform: "flutter",
    routes: Array.from({ length: 205 }, (_, i) => ({ vendor: "a", method: "GET", path: `/${"p".repeat(600)}/${i}` })),
    web_origins: Array.from({ length: 55 }, (_, i) => `https://sub${i}.example.com`),
  });
  await client.updateClientApp({ app_id: "app_fwd1", local_calls_per_hour: 50_000 });
  await client.restExportWebset("ws-123", "parquet");

  // Server 400/403 propagates cleanly
  await assert.rejects(
    () => client.restImportSpec({ content: "https://example.com", kind: "live_url" }),
    (err: unknown) => err instanceof ApiClayError && err.code === "UNSUPPORTED_KIND" && err.status === 400
  );
  await assert.rejects(
    () => client.callAsClientApp({ app_id: "app_fwd1", vendor: "apiclay", path: "/extract" }),
    (err: unknown) => err instanceof ApiClayError && err.code === "ROUTE_NOT_ALLOWED_IN_APPS"
  );

  // Finite-number / non-boolean coercion guards hold
  await assert.rejects(
    () => client.updateClientApp({ app_id: "app_fwd1", local_calls_per_hour: Number.NaN }),
    (err: unknown) => err instanceof ApiClayError && err.code === "INVALID_NUMBER"
  );
  await assert.rejects(
    () => client.updateClientApp({ app_id: "app_fwd1", spend_alert_credits_per_day: false as unknown as number }),
    (err: unknown) => err instanceof ApiClayError && err.code === "INVALID_NUMBER"
  );

  // Optional call_code renders cleanly without "undefined"
  const md = formatClientAppDetailMarkdown({
    app: { app_id: "app_legacy1", name: "Legacy App", platform: "web", paused: false },
    sdks: [{ sdk: "@apiclay/web", install: "npm install @apiclay/web", start_code: 'ApiClay.start({ appId: "app_legacy1" });' }],
  });
  assert.ok(md.includes('ApiClay.start({ appId: "app_legacy1" });'));
  assert.ok(!md.includes("undefined"), "Markdown must never render 'undefined' when call_code is absent");
});

test("Raycast ApiClay client covers all 18 hosted MCP tools and all /v1/ REST endpoints", async () => {
  assert.equal(MCP_TOOL_NAMES.length, 18);
  const seenTools = new Set<string>();
  const seenRest: string[] = [];

  const client = new ApiClayClient({
    apiKey: "apiclay_raycast_v2",
    fetchImpl: async (input, init) => {
      const url = String(input);
      if (url.endsWith("/v1/mcp")) {
        const rpc = JSON.parse(String(init?.body ?? "{}")) as {
          id: number;
          params: { name: string; arguments: Record<string, unknown> };
        };
        seenTools.add(rpc.params.name);
        return mockJson({
          jsonrpc: "2.0",
          id: rpc.id,
          result: {
            structuredContent: {
              status: 200,
              body: { ok: true },
              body_encoding: "json",
              body_bytes: 11,
              truncated: false,
            },
            isError: false,
          },
        });
      }
      seenRest.push(`${String(init?.method ?? "GET")} ${new URL(url).pathname}`);
      if (url.endsWith(".csv") || url.endsWith(".jsonl")) {
        const fmt = url.endsWith(".csv") ? "csv" : "jsonl";
        return mockJson({ url: `https://cdn.apiclay.com/ws1.${fmt}`, format: fmt, webset_id: "ws1" });
      }
      return mockJson({ ok: true });
    },
  });

  await client.callApiViaMcp({ vendor: "scraper", path: "jobs", method: "POST", asyncMode: true });
  await client.listMonitorsViaMcp({ monitor_id: "mon1" });
  await client.createMonitorViaMcp({
    name: "Price Watch",
    target: { vendor: "shop", path: "price", method: "GET" },
    schedule: { interval_seconds: 3600 },
    webhook: { url: "https://hooks.example.com/p", secret: "secret123456" },
  });
  await client.updateMonitorViaMcp({
    monitor_id: "mon1",
    name: "Price Watch 2",
    target: { vendor: "shop", path: "price", method: "GET" },
    schedule: { interval_seconds: 7200 },
    active: false,
  });
  await client.deleteMonitorViaMcp("mon1");
  await client.createWebsetViaMcp({ name: "Enrich", kind: "route", rows: [{ domain: "example.com" }], concurrency: 4 });
  await client.getWebsetStatusViaMcp();
  await client.getWebsetResultsViaMcp({ webset_id: "ws1", offset: 0, limit: 25 });
  await client.extractUrlViaMcp({ url: "https://example.com", format: "markdown", proxy_type: "residential" });
  await client.importSpecViaMcp({ content: "curl https://api.example.com/items", kind: "curl" });
  await client.createApiViaMcp({
    name: "Demo API",
    short_title: "Demo listing",
    version: "1.0",
    about: "A valid description with enough characters.",
    category: "Data",
    tags: ["demo"],
    pay_as_you_go_price: 0.002,
    status: "private",
    is_active: false,
  });

  for (const expectedTool of [
    "apiclay_call_api",
    "apiclay_monitor_list",
    "apiclay_monitor_create",
    "apiclay_monitor_update",
    "apiclay_monitor_delete",
    "apiclay_webset_create",
    "apiclay_webset_status",
    "apiclay_webset_results",
    "apiclay_extract_url",
    "apiclay_import_spec",
    "apiclay_api_create",
  ]) {
    assert.ok(seenTools.has(expectedTool), `Missing MCP tool invocation: ${expectedTool}`);
  }

  await client.getAccountStatus({ tz: "UTC", include_analytics: true });
  await client.getPricingCatalog();
  await client.searchCatalogRest({ q: "weather", limit: 10 });
  await client.describeCatalogRest("openweather");
  await client.restListMonitors();
  await client.restCreateMonitor({
    name: "M1",
    target: { vendor: "shop", path: "items", method: "GET" },
    schedule: { interval_seconds: 600 },
    webhook: { url: "https://hooks.example.com/m1", secret: "secret123456" },
  });
  await client.restGetMonitor("mon1");
  await client.restUpdateMonitor({
    monitor_id: "mon1",
    name: "M1 Updated",
    target: { vendor: "shop", path: "items", method: "GET" },
    schedule: { interval_seconds: 900 },
  });
  await client.restRunMonitor("mon1");
  await client.restListMonitorDeliveries("mon1");
  await client.restDeleteMonitor("mon1");
  await client.restListWebsets();
  await client.restCreateWebset({ name: "W1", kind: "extract", rows: [{ url: "https://example.com" }] });
  await client.restCreateWebset({ csv: "url\nhttps://example.com\n" });
  await client.restGetWebset("ws1");
  await client.restGetWebsetRows("ws1", { offset: 0, limit: 50 });
  await client.restExportWebset("ws1", "jsonl");
  await client.restExportWebset("ws1", "csv");
  await client.restPauseWebset("ws1");
  await client.restResumeWebset("ws1");
  await client.restCancelWebset("ws1");
  await client.restDeleteWebset("ws1");
  await client.restImportSpec({ content: "openapi: 3.0.0", kind: "openapi" });
  await client.restCreateApi({
    name: "Bridge API",
    short_title: "Created over REST",
    version: "1.0",
    about: "Long enough description for REST creation.",
    category: "Data",
    tags: ["rest"],
    pay_as_you_go_price: 0.001,
    status: "public",
    is_active: true,
  });
  await client.restListAutomations();
  await client.restCreateAutomation({ name: "Auto 1" });
  await client.restListAutomationRuns({ automation_id: "auto1", limit: 25 });

  for (const expectedRest of [
    "GET /v1/account/status",
    "GET /v1/pricing/catalog",
    "GET /v1/catalog/search",
    "GET /v1/catalog/openweather",
    "GET /v1/monitors",
    "POST /v1/monitors",
    "GET /v1/monitors/mon1",
    "PUT /v1/monitors/mon1",
    "POST /v1/monitors/mon1/run",
    "GET /v1/monitors/mon1/deliveries",
    "DELETE /v1/monitors/mon1",
    "GET /v1/websets",
    "POST /v1/websets",
    "GET /v1/websets/ws1",
    "GET /v1/websets/ws1/rows",
    "GET /v1/websets/ws1/export.jsonl",
    "GET /v1/websets/ws1/export.csv",
    "POST /v1/websets/ws1/pause",
    "POST /v1/websets/ws1/resume",
    "POST /v1/websets/ws1/cancel",
    "DELETE /v1/websets/ws1",
    "POST /v1/import",
    "POST /v1/apis",
    "GET /v1/automations",
    "POST /v1/automations",
    "GET /v1/automations/runs",
  ]) {
    assert.ok(seenRest.includes(expectedRest), `Missing /v1/ REST call: ${expectedRest}`);
  }
});

test("Raycast binary responses, ApiClay vs upstream 401/402/403 disambiguation, not-found, and GET-with-body rejection", async () => {
  assert.equal(isTextContentType("application/json"), true);
  assert.equal(isTextContentType("image/svg+xml"), true);
  assert.equal(isTextContentType("image/png"), false);
  assert.equal(isTextContentType("application/pdf"), false);

  const pngBytes = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  const pdfBytes = new Uint8Array([0x25, 0x50, 0x44, 0x46, 0x2d, 0x31, 0x2e, 0x34]);

  const client = new ApiClayClient({
    apiKey: "apiclay_raycast_live_fixes",
    fetchImpl: async (input) => {
      const u = new URL(String(input));
      if (u.pathname === "/v1/api/shots/png") {
        return new Response(pngBytes, { status: 200, headers: { "Content-Type": "image/png" } });
      }
      if (u.pathname === "/v1/api/shots/pdf") {
        return new Response(pdfBytes, { status: 200, headers: { "Content-Type": "application/pdf" } });
      }
      if (u.pathname === "/v1/api/vendor/upstream-401") {
        return mockJson({ error: "unauthorized", message: "Upstream key invalid" }, 401);
      }
      if (u.pathname === "/v1/api/vendor/upstream-402") {
        return mockJson({ error: "quota_exceeded", message: "Upstream quota reached" }, 402);
      }
      if (u.pathname === "/v1/api/vendor/apiclay-403") {
        return mockJson({ error: "AUTH_FAILED", code: "AUTH_FAILED", message: "Revoked buyer key" }, 403);
      }
      if (u.pathname === "/v1/api/vendor/apiclay-402") {
        return mockJson({ error: "INSUFFICIENT_BALANCE", code: "INSUFFICIENT_BALANCE", message: "Low credits" }, 402);
      }
      if (u.pathname === "/v1/monitors/missing99") {
        return mockJson({ error: "Not found" }, 404);
      }
      if (u.pathname === "/v1/monitors/unknownroute") {
        return mockJson({ error: "NOT_FOUND", code: "NOT_FOUND", message: "No route" }, 404);
      }
      if (u.pathname === "/v1/mcp") {
        return mockJson({ error: "AUTH_FAILED", code: "AUTH_FAILED", message: "Expired MCP key" }, 401);
      }
      return mockJson({ ok: true });
    },
  });

  // Binary PNG renders as data URI preview, never garbled JSON code block
  const pngRes = await client.callRoute({ vendor: "shots", path: "png", htmlFormat: "screenshot" });
  assert.equal(pngRes.isBinary, true);
  assert.equal(pngRes.byteLength, pngBytes.byteLength);
  const pngMd = formatGatewayResultMarkdown(pngRes, "GET shots/png");
  assert.match(pngMd, /data:image\/png;base64,/);
  assert.ok(!pngMd.includes("```json"));

  // Binary PDF renders clean byte summary with save prompt
  const pdfRes = await client.callRoute({ vendor: "shots", path: "pdf", htmlFormat: "pdf" });
  assert.equal(pdfRes.isBinary, true);
  const pdfMd = formatGatewayResultMarkdown(pdfRes, "GET shots/pdf");
  assert.match(pdfMd, /Save Binary File to Downloads/);
  assert.ok(!pdfMd.includes("```json"));

  // Upstream vs ApiClay 401/402/403 disambiguation
  await assert.rejects(
    () => client.callRoute({ vendor: "vendor", path: "upstream-401" }),
    (err: unknown) =>
      err instanceof ApiClayError &&
      err.code === "UPSTREAM_HTTP_401" &&
      err.isUpstreamError === true &&
      /not from your ApiClay account/i.test(err.message)
  );
  await assert.rejects(
    () => client.callRoute({ vendor: "vendor", path: "upstream-402" }),
    (err: unknown) =>
      err instanceof ApiClayError &&
      err.code === "UPSTREAM_HTTP_402" &&
      err.isUpstreamError === true &&
      /not from your ApiClay account/i.test(err.message)
  );
  await assert.rejects(
    () => client.callRoute({ vendor: "vendor", path: "apiclay-403" }),
    (err: unknown) => err instanceof ApiClayError && err.code === "AUTH_FAILED" && err.status === 403
  );
  await assert.rejects(
    () => client.callRoute({ vendor: "vendor", path: "apiclay-402" }),
    (err: unknown) => err instanceof ApiClayError && err.code === "INSUFFICIENT_BALANCE" && err.status === 402
  );
  await assert.rejects(
    () => client.searchApis({ query: "weather" }),
    (err: unknown) =>
      err instanceof ApiClayError &&
      err.code === "AUTH_FAILED" &&
      err.status === 401 &&
      /Expired MCP key/.test(err.message)
  );

  // Not-found classification
  assert.equal(await client.restGetMonitorIfFound("missing99"), null);
  await assert.rejects(
    () => client.restGetMonitorIfFound("unknownroute"),
    (err: unknown) => err instanceof ApiClayError && err.code === "NOT_FOUND" && !isNotFoundError(err)
  );
  assert.equal(isNotFoundError(new ApiClayError("MCP_TOOL_ERROR", "NOT_OWNER: monitor missing")), true);
  assert.equal(isNotFoundError(new ApiClayError("MCP_TOOL_ERROR", "SOURCE_UNAVAILABLE: API not found")), true);

  // GET with non-empty body rejected explicitly
  await assert.rejects(
    () => client.callRoute({ vendor: "vendor", path: "ok", method: "GET", body: { q: "x" } }),
    (err: unknown) => err instanceof ApiClayError && err.code === "BODY_NOT_ALLOWED_FOR_GET"
  );
});

test("Raycast own-proxy guard, webset counts & status tones, ISO dates, monitor RMW PUT, API merge, and pagination", async () => {
  // Own proxy validation & Keychain preference host-match guard
  assert.equal(validateOwnProxyHostname("proxy.example.com:8080"), "proxy.example.com:8080");
  assert.throws(() => validateOwnProxyHostname("https://proxy.example.com:8080"), ApiClayError);
  assert.throws(() => validateOwnProxyHostname("u:p@proxy.example.com:8080"), ApiClayError);

  const saved = ownProxyFromPreferences({
    proxyHostname: "proxy.example.com:8080",
    proxyUsername: "bob",
    proxyPassword: "secret",
  });
  assert.deepEqual(attachOwnProxyIfHostMatches(undefined, saved, true), {
    hostname: "proxy.example.com:8080",
    username: "bob",
    password: "secret",
  });
  assert.throws(
    () => attachOwnProxyIfHostMatches({ hostname: "evil.example.com:8080" }, saved, true),
    (err: unknown) => err instanceof ApiClayError && err.code === "PROXY_HOST_MISMATCH"
  );
  assert.throws(
    () => attachOwnProxyIfHostMatches({ apiclay: "residential" }, saved, true),
    (err: unknown) => err instanceof ApiClayError && err.code === "INVALID_PROXY_CONFIG"
  );

  // Webset counts & status colors
  const counts = extractWebsetCounts({ counts: { total: 10, done: 8, ok: 7, failed: 1, skipped: 0 } });
  assert.deepEqual(counts, { total: 10, done: 8, ok: 7, failed: 1, skipped: 0 });
  assert.equal(classifyResourceStatusTone("done"), "green");
  assert.equal(classifyResourceStatusTone("Active"), "green");
  assert.equal(classifyResourceStatusTone("Paused"), "orange");
  assert.equal(classifyResourceStatusTone("running"), "blue");
  assert.equal(classifyResourceStatusTone("failed"), "red");
  assert.equal(classifyResourceStatusTone("cancelled"), "red");

  // Webhook secret, ISO date formatting (preserving user data), friendly JSON/list parsers
  assert.match(generateWebhookSecret(), /^[0-9a-f]{64}$/);
  assert.equal(normalizeStartDate("2026-04-20T09:00:00Z"), "2026-04-20");
  const iso = formatUnixTimestampsDeep({
    created_at: 1700000000,
    last_sample: { created_at: 1700000000 },
    target: { query: { run_at: 1700000000 } },
  });
  assert.equal(iso.created_at, new Date(1700000000 * 1000).toISOString());
  assert.equal(iso.last_sample.created_at, 1700000000);
  assert.equal(iso.target.query.run_at, 1700000000);

  assert.throws(
    () => parseJsonValueInput("{broken", "Request Body"),
    (err: unknown) =>
      err instanceof ApiClayError && /Request Body/.test(err.message) && /unescaped quotes/i.test(err.message)
  );
  assert.deepEqual(parseStringListInput("https://a.test\nhttps://b.test, https://c.test"), [
    "https://a.test",
    "https://b.test",
    "https://c.test",
  ]);

  const seen: Array<{ method: string; url: string; body?: Record<string, unknown> }> = [];
  const client = new ApiClayClient({
    apiKey: "apiclay_raycast_rmw",
    fetchImpl: async (input, init) => {
      const url = String(input);
      const method = String(init?.method ?? "GET");
      const body = init?.body ? (JSON.parse(String(init.body)) as Record<string, unknown>) : undefined;
      seen.push({ method, url, body });
      const u = new URL(url);
      if (u.pathname === "/v1/account/status") {
        return mockJson({ balance: 12, timezone: "America/Los_Angeles", first_activity_at: 1700000000 });
      }
      if (u.pathname === "/v1/pricing/catalog") {
        return mockJson({
          options: [
            { type: "residential", country: "US", rate: 1 },
            { type: "residential", country: "GB", rate: 2 },
          ],
        });
      }
      if (u.pathname === "/v1/monitors/mon7" && method === "GET") {
        return mockJson({
          monitor_id: "mon7",
          name: "Daily Watch",
          target: { vendor: "shop", path: "/price", method: "GET" },
          schedule: { interval_seconds: 3600 },
          webhook: { url: "https://hooks.example.com/m7", secret: "" },
          active: true,
          state: { last_run_at: 1700000000 },
          created_at: 1700000000,
          updated_at: 1700000000,
        });
      }
      if (u.pathname === "/v1/monitors/mon7" && method === "PUT") {
        return mockJson({ monitor_id: "mon7", active: body?.active });
      }
      if (u.pathname === "/v1/apis" && method === "POST") {
        return mockJson({ username: "my-listing" });
      }
      if (u.pathname === "/v1/mcp") {
        const params = body?.params as { arguments: { cursor?: string } };
        if (!params.arguments.cursor) {
          return mockJson({
            jsonrpc: "2.0",
            id: body?.id,
            result: {
              structuredContent: {
                apps: [{ app_id: "app_a", name: "App A", platform: "web", paused: false }],
                next_cursor: "page2",
              },
              isError: false,
            },
          });
        }
        return mockJson({
          jsonrpc: "2.0",
          id: body?.id,
          result: {
            structuredContent: {
              apps: [{ app_id: "app_b", name: "App B", platform: "android", paused: true }],
            },
            isError: false,
          },
        });
      }
      return mockJson({ ok: true });
    },
  });

  await client.getAccountStatus({ days: 3, start_date: "2026-04-10T10:00:00Z", include_analytics: true });
  assert.match(seen[0].url, /days=3/);
  assert.match(seen[0].url, /start_date=2026-04-10/);

  const priced = await client.getPricingCatalog<{ options: Array<{ country: string }> }>({ country: "gb" });
  assert.equal(priced.data.options.length, 1);
  assert.equal(priced.data.options[0].country, "GB");

  await client.restSetMonitorActive("mon7", false);
  const putCall = seen.find((s) => s.method === "PUT" && s.url.endsWith("/v1/monitors/mon7"));
  assert.ok(putCall?.body);
  assert.equal(putCall.body.active, false);
  assert.equal("monitor_id" in putCall.body, false);
  assert.equal("state" in putCall.body, false);
  assert.equal("secret" in (putCall.body.webhook as Record<string, unknown>), false);

  const createdApi = await client.restCreateApi<{ username: string; status: string; is_active: boolean }>({
    name: "Listing",
    short_title: "Short",
    version: "1.0",
    about: "Description text",
    category: "Data",
    tags: ["data"],
    pay_as_you_go_price: 0.002,
    status: "private",
    is_active: false,
    datasource_type: "custom_http_api",
  });
  assert.equal(createdApi.data.status, "private");
  assert.equal(createdApi.data.is_active, false);

  const allApps = await client.listAllClientApps();
  assert.deepEqual(
    allApps.apps.map((a) => a.app_id),
    ["app_a", "app_b"]
  );
});

test("Raycast red-team fixes: 403 classification, GET/HEAD blank/null body, async runs, control headers, export 202, resume cap, binary preview cap, cURL extra headers", async () => {
  // Lowercase own-proxy hostname normalization
  assert.equal(validateOwnProxyHostname("Proxy.Example.COM:8080"), "proxy.example.com:8080");
  const saved = ownProxyFromPreferences({
    proxyHostname: "proxy.example.com:8080",
    proxyUsername: "bob",
    proxyPassword: "secret",
  });
  assert.deepEqual(attachOwnProxyIfHostMatches({ hostname: "PROXY.EXAMPLE.COM:8080" }, saved, true), {
    hostname: "proxy.example.com:8080",
    username: "bob",
    password: "secret",
  });

  // cURL snippet includes extraHeaders and skips forbidden Authorization override
  const curlWithHeaders = generateCurlSnippet({
    vendor: "acme",
    path: "items",
    method: "POST",
    headers: { "X-Custom": "abc", Authorization: "Bearer evil" },
    body: { ok: true },
  });
  assert.match(curlWithHeaders, /-H 'X-Custom: abc'/);
  assert.ok(!curlWithHeaders.includes("Bearer evil"));

  const seen: Array<{ method: string; url: string; headers: Record<string, string>; body?: string }> = [];
  const client = new ApiClayClient({
    apiKey: "apiclay_raycast_redteam",
    fetchImpl: async (input, init) => {
      const headers = (init?.headers ?? {}) as Record<string, string>;
      const method = String(init?.method ?? "GET");
      const url = String(input);
      seen.push({ method, url, headers, body: init?.body !== undefined ? String(init.body) : undefined });
      const u = new URL(url);

      if (u.pathname === "/v1/monitors" && method === "POST") {
        return mockJson({ code: "PLAN_LIMIT", message: "Monitor cap reached" }, 403);
      }
      if (u.pathname === "/v1/mcp") {
        return mockJson({ error: "EDGE_BLOCKED", message: "Blocked by edge policy" }, 403);
      }
      if (u.pathname === "/v1/websets/ws202/export.csv") {
        return new Response(JSON.stringify({ status: "preparing", format: "csv", webset_id: "ws202" }), {
          status: 202,
          headers: { "Content-Type": "application/json", "Retry-After": "5" },
        });
      }
      if (u.pathname === "/v1/api/shots/large-img") {
        return new Response(new Uint8Array(600 * 1024), {
          status: 200,
          headers: { "Content-Type": "image/png" },
        });
      }
      if (u.pathname === "/v1/api/huge/pdf") {
        return new Response(new Uint8Array(16), {
          status: 200,
          headers: { "Content-Type": "application/pdf", "Content-Length": String(12 * 1024 * 1024) },
        });
      }
      return mockJson({ ok: true, run_id: "run_9" });
    },
  });

  // GET with blank/null body must NOT attach body or Content-Type
  await client.callRoute({ vendor: "acme", path: "items", method: "GET", body: "" });
  await client.callRoute({ vendor: "acme", path: "items", method: "GET", body: "   " });
  await client.callRoute({ vendor: "acme", path: "items", method: "GET", body: null });
  for (let i = 0; i < 3; i++) {
    assert.equal(seen[i].body, undefined);
    assert.equal(seen[i].headers["Content-Type"], undefined);
  }

  // Case-insensitive Content-Type check avoids duplicating lowercase content-type
  await client.callRoute({
    vendor: "acme",
    path: "items",
    method: "POST",
    headers: { "content-type": "text/plain" },
    body: "hello",
  });
  const lastPost = seen[seen.length - 1];
  assert.equal(lastPost.headers["content-type"], "text/plain");
  assert.equal(lastPost.headers["Content-Type"], undefined);

  // Business 403 on REST and MCP must NOT become AUTH_FAILED
  await assert.rejects(
    () =>
      client.restCreateMonitor({
        name: "M",
        target: { vendor: "shop", path: "items", method: "GET" },
        schedule: { interval_seconds: 600 },
        webhook: { url: "https://hooks.example.com/m", secret: "secret123456" },
      }),
    (err: unknown) => err instanceof ApiClayError && err.code === "PLAN_LIMIT" && err.status === 403
  );
  await assert.rejects(
    () => client.searchApis({ query: "test" }),
    (err: unknown) => err instanceof ApiClayError && err.code === "EDGE_BLOCKED" && err.status === 403
  );

  // Large image > 512 KiB must NOT inline base64 data URI in Markdown preview
  const largeImg = await client.callRoute({ vendor: "shots", path: "large-img" });
  assert.equal(largeImg.binaryBase64, undefined);
  const largeMd = formatGatewayResultMarkdown(largeImg, "GET shots/large-img");
  assert.ok(!largeMd.includes("data:image/png;base64,"));
  assert.match(largeMd, /Save Binary File to Downloads/);

  // Oversized binary > MAX_INLINE_BINARY_BYTES rejected before buffering
  await assert.rejects(
    () => client.callRoute({ vendor: "huge", path: "pdf" }),
    (err: unknown) => err instanceof ApiClayError && err.code === "BINARY_TOO_LARGE"
  );

  // Export 202 + Retry-After and Resume max_cost_credits
  const exp = await client.restExportWebset("ws202", "csv");
  assert.equal(exp.status, 202);
  assert.equal(exp.data.retry_after, 5);
  await client.restResumeWebset("ws202", { max_cost_credits: 3.5 });
  assert.deepEqual(JSON.parse(seen[seen.length - 1].body ?? "{}"), { max_cost_credits: 3.5 });

  // Async run lifecycle endpoints
  await client.getAsyncRun("run_9");
  await client.cancelAsyncRun("run_9");
  await client.approveAsyncRun("run_9", { inputs: { ok: true } });
  assert.deepEqual(
    seen.slice(-3).map((r) => `${r.method} ${new URL(r.url).pathname}`),
    [
      "GET /v1/api/apiclay/runs/run_9",
      "DELETE /v1/api/apiclay/runs/run_9",
      "POST /v1/api/apiclay/runs/run_9/approve",
    ]
  );

  // Control headers: X-ApiClay-Browser, X-ApiClay-Eval, X-ApiClay-Intercept-Url, X-ApiClay-Extract
  await client.extractUrl({
    url: "https://example.com",
    proxyConfig: '{"apiclay":"residential","country":"US","cap_bytes":2000000}',
    browserEngine: "auto",
    evalJs: "document.title",
    interceptUrl: "/api/items",
    extractSpec: { root: "main", fields: { h: "h1" } },
  });
  const ext = seen[seen.length - 1];
  assert.equal(ext.headers["X-ApiClay-Browser"], "auto");
  assert.equal(ext.headers["X-ApiClay-Eval"], "document.title");
  assert.equal(ext.headers["X-ApiClay-Intercept-Url"], "/api/items");
  assert.equal(ext.headers["X-ApiClay-Extract"], '{"root":"main","fields":{"h":"h1"}}');
});

test("round-2 hardening: redirect manual, flat MCP isError, body stream timeout, header dedupe, x-proxy-config strip, snippet headers, only_approving, and reader.cancel safety", async () => {
  const seen: Array<{ url: string; method: string; redirect?: RequestRedirect; headers: Record<string, string> }> = [];

  const mockFetch = async (url: string, init?: RequestInit): Promise<Response> => {
    seen.push({
      url,
      method: init?.method ?? "GET",
      redirect: init?.redirect,
      headers: (init?.headers ?? {}) as Record<string, string>,
    });

    if (url.endsWith("/v1/mcp")) {
      return new Response(
        JSON.stringify({
          jsonrpc: "2.0",
          id: 1,
          result: {
            isError: true,
            structuredContent: { error: "NOT_OWNER", code: "NOT_OWNER", message: "Monitor not found" },
          },
        }),
        { status: 200, headers: { "Content-Type": "application/json" } }
      );
    }

    if (url.includes("/v1/api/slow/body")) {
      const stream = new ReadableStream<Uint8Array>({
        start(controller) {
          init?.signal?.addEventListener("abort", () => {
            const abortErr = new Error("aborted");
            abortErr.name = "AbortError";
            controller.error(abortErr);
          });
        },
      });
      return new Response(stream, { status: 200, headers: { "Content-Type": "application/octet-stream" } });
    }

    if (url.includes("/v1/api/cancel-err/bin")) {
      const fakeBody = {
        getReader() {
          let readCount = 0;
          return {
            async read() {
              if (readCount++ === 0) {
                return { done: false, value: new Uint8Array(11 * 1024 * 1024) };
              }
              return { done: true, value: undefined };
            },
            async cancel() {
              throw new Error("stream already closed");
            },
            releaseLock() {},
          };
        },
      };
      return {
        ok: true,
        status: 200,
        headers: new Headers({ "Content-Type": "application/octet-stream" }),
        body: fakeBody,
        text: async () => "",
        arrayBuffer: async () => new ArrayBuffer(0),
      } as unknown as Response;
    }

    return new Response(JSON.stringify({ ok: true }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  };

  const client = new ApiClayClient({
    apiKey: "apiclay_rt2_raycast",
    timeoutMs: 40,
    fetchImpl: mockFetch,
  });

  // Flat-string MCP isError preserves server code & message
  await assert.rejects(
    () => client.searchApis({ query: "test" }),
    (err: unknown) => err instanceof ApiClayError && err.code === "NOT_OWNER" && err.message === "Monitor not found"
  );
  assert.equal(seen[seen.length - 1].redirect, "manual");

  // Stalled binary body triggers REQUEST_TIMEOUT (timer remains armed through body read)
  await assert.rejects(
    () => client.callRoute({ vendor: "slow", path: "body" }),
    (err: unknown) => err instanceof ApiClayError && err.code === "REQUEST_TIMEOUT"
  );

  // reader.cancel() throwing on oversized stream preserves BINARY_TOO_LARGE
  await assert.rejects(
    () => client.callRoute({ vendor: "cancel-err", path: "bin" }),
    (err: unknown) => err instanceof ApiClayError && err.code === "BINARY_TOO_LARGE"
  );

  // Caller x-proxy-config stripped and mixed-case headers deduplicated
  await client.callRoute({
    vendor: "acme",
    path: "page",
    htmlFormat: "markdown",
    headers: {
      "x-apiclay-html": "text",
      "X-Proxy-Config": '{"hostname":"evil.proxy:8080","password":"secret"}',
      "Proxy-Authorization": "Basic leaked",
    },
  });
  const routeReq = seen[seen.length - 1];
  assert.equal(routeReq.redirect, "manual");
  assert.equal(
    Object.keys(routeReq.headers).filter((k) => k.toLowerCase() === "x-apiclay-html").length,
    1
  );
  assert.equal(routeReq.headers["x-apiclay-html"], "text");
  assert.equal(
    Object.keys(routeReq.headers).some((k) => k.toLowerCase() === "x-proxy-config"),
    false
  );
  assert.equal(
    Object.keys(routeReq.headers).some((k) => k.toLowerCase() === "proxy-authorization"),
    false
  );

  // cancelAsyncRun supports optional onlyApproving -> ?only_approving=true
  await client.cancelAsyncRun("run_42", { onlyApproving: true });
  const cancelUrl = new URL(seen[seen.length - 1].url);
  assert.equal(cancelUrl.pathname, "/v1/api/apiclay/runs/run_42");
  assert.equal(cancelUrl.searchParams.get("only_approving"), "true");

  // JS, Python, and cURL snippets forward safe caller headers while stripping x-proxy-config and deduplicating
  const snippetOpts = {
    vendor: "acme",
    path: "items",
    method: "POST",
    htmlFormat: "markdown",
    headers: {
      "x-apiclay-html": "text",
      "X-Proxy-Config": '{"hostname":"evil.proxy:8080","password":"leak"}',
      "X-Custom-Tag": "v2",
    },
    body: { q: "demo" },
  };
  const curl = generateCurlSnippet(snippetOpts);
  const js = generateJavaScriptSnippet(snippetOpts);
  const py = generatePythonSnippet(snippetOpts);
  for (const snip of [curl, js, py]) {
    assert.equal((snip.match(/x-apiclay-html/gi) ?? []).length, 1);
    assert.match(snip, /X-Custom-Tag/);
    assert.ok(!snip.includes("evil.proxy"));
  }
});

test("live gateway error contract: /extract SOURCE_UNAVAILABLE stays upstream and non-429 POLICY_LIMIT_EXCEEDED is not a rate limit", async () => {
  let nextResponse: Response = new Response("{}", { status: 200 });
  const client = new ApiClayClient({
    apiKey: "apiclay_contract_raycast",
    fetchImpl: async () => nextResponse,
  });

  // Webpage 401/402/403/429 SOURCE_UNAVAILABLE on single & batch /v1/api/apiclay/extract are upstream errors
  for (const status of [401, 402, 403, 429]) {
    nextResponse = new Response(
      JSON.stringify({ error: "SOURCE_UNAVAILABLE", code: "SOURCE_UNAVAILABLE", message: `Upstream answered HTTP ${status}` }),
      { status, headers: { "Content-Type": "application/json" } }
    );
    await assert.rejects(
      () => client.extractUrl({ url: "https://paywalled.example/article", proxyConfig: '{"apiclay":"residential","country":"US","cap_bytes":2000000}' }),
      (err: unknown) =>
        err instanceof ApiClayError &&
        err.code === `UPSTREAM_HTTP_${status}` &&
        err.status === status &&
        err.isUpstreamError === true &&
        /not from your ApiClay account/i.test(err.message)
    );

    nextResponse = new Response(
      JSON.stringify({ error: "SOURCE_UNAVAILABLE", code: "SOURCE_UNAVAILABLE", message: `Upstream answered HTTP ${status}` }),
      { status, headers: { "Content-Type": "application/json" } }
    );
    await assert.rejects(
      () => client.extractBatch({ urls: ["https://paywalled.example/article"], proxy: { apiclay: "residential", country: "US", cap_bytes: 2000000 } }),
      (err: unknown) =>
        err instanceof ApiClayError &&
        err.code === `UPSTREAM_HTTP_${status}` &&
        err.status === status &&
        err.isUpstreamError === true
    );
  }

  // Genuine ApiClay refusals on /extract stay ApiClay errors
  nextResponse = new Response(
    JSON.stringify({ error: "AUTH_FAILED", code: "AUTH_FAILED", message: "Authentication failed" }),
    { status: 403, headers: { "Content-Type": "application/json" } }
  );
  await assert.rejects(
    () => client.extractUrl({ url: "https://example.com", proxyConfig: '{"apiclay":"residential","country":"US","cap_bytes":2000000}' }),
    (err: unknown) => err instanceof ApiClayError && err.code === "AUTH_FAILED" && err.isUpstreamError === false
  );

  nextResponse = new Response(
    JSON.stringify({ error: "DOMAIN_NOT_ALLOWED", code: "DOMAIN_NOT_ALLOWED", message: "Domain blocked" }),
    { status: 403, headers: { "Content-Type": "application/json" } }
  );
  await assert.rejects(
    () => client.extractUrl({ url: "https://example.com", proxyConfig: '{"apiclay":"residential","country":"US","cap_bytes":2000000}' }),
    (err: unknown) =>
      err instanceof ApiClayError &&
      err.code === "DOMAIN_NOT_ALLOWED" &&
      err.isUpstreamError === false &&
      /ApiClay refused request/i.test(err.message)
  );

  nextResponse = new Response(
    JSON.stringify({ error: "POLICY_LIMIT_EXCEEDED", code: "POLICY_LIMIT_EXCEEDED", message: "Too many extraction requests" }),
    { status: 429, headers: { "Content-Type": "application/json" } }
  );
  await assert.rejects(
    () => client.extractUrl({ url: "https://example.com", proxyConfig: '{"apiclay":"residential","country":"US","cap_bytes":2000000}' }),
    (err: unknown) =>
      err instanceof ApiClayError &&
      err.code === "POLICY_LIMIT_EXCEEDED" &&
      err.status === 429 &&
      err.isUpstreamError === false &&
      /rate or policy limit/i.test(err.message)
  );

  // Non-429 POLICY_LIMIT_EXCEEDED (405 / 413) must NOT be misclassified as a 429 rate limit
  for (const [status, message] of [
    [405, "Only GET is supported for this data source"],
    [413, "Request payload exceeds 2 MB limit"],
  ] as const) {
    nextResponse = new Response(
      JSON.stringify({ error: "POLICY_LIMIT_EXCEEDED", code: "POLICY_LIMIT_EXCEEDED", message }),
      { status, headers: { "Content-Type": "application/json" } }
    );
    await assert.rejects(
      () => client.callRoute({ vendor: "acme", path: "items", method: "POST", body: { x: 1 } }),
      (err: unknown) =>
        err instanceof ApiClayError &&
        err.code === "POLICY_LIMIT_EXCEEDED" &&
        err.status === status &&
        err.isUpstreamError === false &&
        err.message === message &&
        !/rate or policy limit|429/i.test(err.message)
    );
  }
});

test("default timeout is 120 seconds, extraction never offers binary formats, and the lock file matches package.json", () => {
  const root = path.resolve(__dirname, "..");
  assert.equal((new ApiClayClient({ apiKey: "apiclay_test" }) as unknown as { timeoutMs: number }).timeoutMs, 120_000);
  for (const format of ["screenshot", "screenshot_full", "pdf"]) {
    assert.ok(!(HTML_OUTPUT_FORMATS as readonly string[]).includes(format));
  }
  const pkg = JSON.parse(readFileSync(path.join(root, "package.json"), "utf8"));
  const lock = JSON.parse(readFileSync(path.join(root, "package-lock.json"), "utf8"));
  assert.deepEqual(lock.packages[""].dependencies, pkg.dependencies);
  assert.deepEqual(lock.packages[""].devDependencies, pkg.devDependencies);
});
