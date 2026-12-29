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
  MCP_PROTOCOL_VERSION,
  MCP_TOOL_NAMES,
  WAIT_UNTIL_MODES,
  buildControlHeaders,
  buildExtractUrl,
  buildGatewayUrl,
  formatBatchExtractMarkdown,
  formatClientAppDetailMarkdown,
  formatDescribeMarkdown,
  formatGatewayResultMarkdown,
  generateClientAppSnippet,
  generateCurlSnippet,
  generateExtractCurlSnippet,
  generateJavaScriptSnippet,
  generateMcpConfigJson,
  generatePythonSnippet,
  normalizeRoutePath,
  parseClientAppRoutesText,
  parseJsonObjectInput,
  validateBaseUrl,
  validateBridgeId,
  validateClientAppId,
  validateClientAppVendor,
  validateImportKind,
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
        return new Response("col\n1\n", { status: 200, headers: { "Content-Type": "text/plain" } });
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
