export const DEFAULT_BASE_URL = "https://api.apiclay.com";
export const GATEWAY_API_PREFIX = "/v1/api";
export const EXTRACT_ROUTE_PATH = "/v1/api/apiclay/extract";
export const MCP_ENDPOINT_PATH = "/v1/mcp";
export const MCP_PROTOCOL_VERSION = "2025-06-18";
export const DEFAULT_PROXY_CONFIG = '{"apiclay":"residential","country":"US","cap_bytes":2000000}';
export const MAX_EXTRACT_BATCH_URLS = 20;
export const MAX_HTML_SELECTOR_BYTES = 256;
export const MAX_HEADER_VALUE_BYTES = 8192;
export const MAX_INLINE_BINARY_BYTES = 10 * 1024 * 1024;
export const MAX_PREVIEW_IMAGE_BYTES = 512 * 1024;
export const CLIENT_APP_PLATFORMS = ["web", "ios", "android"] as const;
export type ClientAppPlatform = (typeof CLIENT_APP_PLATFORMS)[number];
export const CLIENT_APP_MAX_LOCAL_CALLS_PER_HOUR = 10_000;
export const CLIENT_APP_MAX_ROUTES = 200;
export const CLIENT_APP_MAX_ORIGINS = 50;
export const WAIT_UNTIL_MODES = ["load", "domcontentloaded", "networkidle0", "networkidle2", "done"] as const;
export type WaitUntilMode = (typeof WAIT_UNTIL_MODES)[number];
export const IMPORT_KINDS = ["auto", "curl", "postman", "openapi", "har", "recorder"] as const;
export type ImportKind = (typeof IMPORT_KINDS)[number];
export const WEBSET_KINDS = ["route", "extract"] as const;
export type WebsetKind = (typeof WEBSET_KINDS)[number];
export const WEBSET_EXPORT_FORMATS = ["jsonl", "csv"] as const;
export type WebsetExportFormat = (typeof WEBSET_EXPORT_FORMATS)[number];
export const API_LISTING_STATUSES = ["public", "private"] as const;
export type ApiListingStatus = (typeof API_LISTING_STATUSES)[number];

export const MCP_TOOL_NAMES = [
  "apiclay_search_apis",
  "apiclay_describe_api",
  "apiclay_call_api",
  "apiclay_client_apps_list",
  "apiclay_client_app_create",
  "apiclay_client_app_add",
  "apiclay_client_app_update",
  "apiclay_client_app_call",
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
] as const;
export type McpToolName = (typeof MCP_TOOL_NAMES)[number];

export const HTML_OUTPUT_FORMATS = [
  "markdown",
  "json",
  "page_json",
  "semantic_tree",
  "text",
  "links",
  "xhr_json",
] as const;
export type HtmlOutputFormat = (typeof HTML_OUTPUT_FORMATS)[number];

export const ROUTE_HTML_OUTPUT_FORMATS = [
  "json",
  "raw",
  "markdown",
  "semantic_tree",
  "text",
  "links",
  "assets",
  "screenshot",
  "screenshot_full",
  "pdf",
  "xhr_json",
  "page_json",
] as const;
export type RouteHtmlOutputFormat = (typeof ROUTE_HTML_OUTPUT_FORMATS)[number];

export const RENDER_MODES = ["auto", "static", "js"] as const;
export type RenderMode = (typeof RENDER_MODES)[number];

export const HTTP_METHODS = ["GET", "POST", "PUT", "PATCH", "DELETE"] as const;
export type HttpMethod = (typeof HTTP_METHODS)[number];

export const DATASOURCE_TYPES = [
  "swagger",
  "mongodb",
  "mysql",
  "postgresql",
  "file",
  "excel/csv",
  "airtable",
  "custom_http_api",
  "api_aggregator",
] as const;
export type DatasourceType = (typeof DATASOURCE_TYPES)[number];

const HEADER_NAME_RE = /^[A-Za-z0-9!#$%&'*+.^_`|~-]{1,128}$/;
const HTTP_METHOD_TOKEN_RE = /^[A-Za-z][A-Za-z-]*$/;
const APP_ID_RE = /^app_[A-Za-z0-9_-]+$/;
const CONTROL_CHAR_RE = /[\u0000-\u001f\u007f]/;
const FORBIDDEN_CALLER_HEADERS = new Set([
  "authorization",
  "token",
  "host",
  "cookie",
  "x-proxy-config",
  "proxy-authorization",
]);

function setHeaderCaseInsensitive(headers: Record<string, string>, name: string, value: string): void {
  const lower = name.toLowerCase();
  for (const existing of Object.keys(headers)) {
    if (existing.toLowerCase() === lower && existing !== name) {
      delete headers[existing];
    }
  }
  headers[name] = value;
}
const TEXT_CONTENT_TYPE_RE =
  /^(text\/.*|application\/(.*\+)?(json|xml|jsonl|ndjson|x-ndjson|yaml|x-yaml|javascript|x-www-form-urlencoded)|image\/svg\+xml)$/i;
const USER_DATA_TIMESTAMP_SKIP_KEYS = new Set([
  "target",
  "trigger_route",
  "input",
  "inputs",
  "result",
  "output_json",
  "last_sample",
  "extract",
  "browser_actions",
  "variable_defaults",
]);
const MONITOR_READ_ONLY_KEYS = new Set([
  "monitor_id",
  "id",
  "_id",
  "state",
  "created_at",
  "updated_at",
  "webhook_secret",
]);

export interface ApiClayPreferences {
  apiKey: string;
  baseUrl?: string;
  defaultProxyConfig?: string;
  proxyHostname?: string;
  proxyUsername?: string;
  proxyPassword?: string;
  defaultClientAppId?: string;
}

export interface OwnProxyCredentials {
  hostname: string;
  username?: string;
  password?: string;
}

export interface McpPricing {
  cost_per_request: number;
  credits_per_call: number;
  trial_requests: number;
}

export interface McpSearchItem {
  vendor: string;
  title: string;
  short_description?: string;
  category?: string;
  tags: string[];
  datasource_type: string;
  visibility: string;
  pricing: McpPricing;
  route_count: number;
}

export interface McpSearchOutput {
  query?: string;
  category?: string;
  datasource_type?: string;
  count: number;
  results: McpSearchItem[];
  billing_note: string;
}

export interface McpFieldOut {
  name: string;
  type: string;
  required: boolean;
  description?: string;
  options?: string[];
  max_picks?: number;
}

export interface McpBodyOut {
  mode: string;
  fields?: McpFieldOut[];
  public_sample?: unknown;
}

export interface McpDeliveryOut {
  render_mode?: string;
  wait_until?: string;
  output_mode?: string;
}

export interface McpCallExample {
  vendor: string;
  path: string;
  method: string;
  query?: Record<string, string>;
  headers?: Record<string, string>;
  body?: unknown;
}

export interface McpRouteOut {
  kind: string;
  id?: string;
  name?: string;
  method: string;
  path: string;
  headers?: McpFieldOut[];
  query?: McpFieldOut[];
  path_params?: McpFieldOut[];
  body?: McpBodyOut;
  proxy?: string;
  proxy_note?: string;
  browser_note?: string;
  delivery?: McpDeliveryOut;
  example: McpCallExample;
}

export interface McpDescribeOutput {
  vendor: string;
  title: string;
  short_description?: string;
  about?: string;
  category?: string;
  tags: string[];
  datasource_type: string;
  visibility: string;
  pricing: McpPricing;
  call_path_prefix: string;
  routes: McpRouteOut[];
  truncated?: boolean;
  notes: string[];
}

export interface McpRpcRequest {
  jsonrpc: "2.0";
  id: number | string;
  method: string;
  params?: Record<string, unknown>;
}

export interface McpRpcError {
  code: number;
  message: string;
  data?: unknown;
}

export interface McpToolResult {
  content?: Array<{ type: string; text?: string }>;
  structuredContent?: unknown;
  isError?: boolean;
}

export interface McpRpcResponse<T = unknown> {
  jsonrpc: "2.0";
  id: number | string | null;
  result?: T;
  error?: McpRpcError;
}

export interface ControlHeaderOptions {
  htmlFormat?: HtmlOutputFormat | string;
  htmlSelector?: string;
  renderMode?: RenderMode | string;
  browserEngine?: string;
  waitUntil?: WaitUntilMode | string;
  evalJs?: string;
  interceptUrl?: string;
  extractSpec?: string | Record<string, unknown>;
  proxyConfig?: string | Record<string, unknown>;
  requestId?: string;
  asyncMode?: boolean;
}

export interface CallRouteOptions extends ControlHeaderOptions {
  vendor: string;
  path: string;
  method?: HttpMethod | string;
  query?: Record<string, string | number | boolean | undefined | null>;
  headers?: Record<string, string>;
  body?: unknown;
}

export interface ExtractUrlOptions extends ControlHeaderOptions {
  url: string;
  proxyConfig: string | Record<string, unknown>;
}

export interface BatchExtractOptions {
  urls: string[];
  proxy: string | Record<string, unknown>;
  outputMode?: HtmlOutputFormat | string;
  renderMode?: RenderMode | string;
  browserEngine?: string;
  waitUntil?: string;
  htmlSelector?: string;
  evalJs?: string;
  interceptUrl?: string;
  extractSpec?: string | Record<string, unknown>;
  requestId?: string;
}

export interface BatchExtractLine {
  index: number;
  url: string;
  status: number;
  content_type?: string;
  result?: unknown;
  error?: string;
  message?: string;
  charged?: boolean;
  browser_fee?: number;
  proxy_fee?: number;
  data_bytes?: number;
}

export interface BillingMetadata {
  extractCost?: string;
  browserFee?: string;
  proxyFee?: string;
  dataBytes?: string;
}

export interface GatewayResponse<T = unknown> {
  status: number;
  ok: boolean;
  contentType: string;
  headers: Record<string, string>;
  billing: BillingMetadata;
  data: T;
  rawText: string;
  isBinary?: boolean;
  byteLength?: number;
  binaryData?: Uint8Array;
  binaryBase64?: string;
}

export class ApiClayError extends Error {
  readonly code: string;
  readonly status: number;
  readonly details?: unknown;
  readonly isNotFound: boolean;
  readonly isUpstreamError: boolean;

  constructor(
    code: string,
    message: string,
    status = 0,
    details?: unknown,
    options: { isNotFound?: boolean; isUpstreamError?: boolean } = {},
  ) {
    super(message);
    this.name = "ApiClayError";
    this.code = code;
    this.status = status;
    this.details = details;
    this.isNotFound = Boolean(options.isNotFound);
    this.isUpstreamError = Boolean(options.isUpstreamError);
  }
}

export type FetchLike = (input: string | URL, init?: RequestInit) => Promise<Response>;

export interface ApiClayClientConfig {
  apiKey: string;
  baseUrl?: string;
  timeoutMs?: number;
  allowInsecureLocalhost?: boolean;
  fetchImpl?: FetchLike;
}

export interface McpCallApiParams {
  vendor: string;
  path: string;
  method?: HttpMethod | string;
  query?: Record<string, string | number | boolean | undefined | null>;
  headers?: Record<string, string>;
  body?: unknown;
  asyncMode?: boolean;
}

export interface ClientAppRouteSpec {
  vendor: string;
  method: HttpMethod | string;
  path: string;
}

export interface ClientAppOut {
  app_id: string;
  name: string;
  platform: ClientAppPlatform | string;
  paused: boolean;
  routes?: ClientAppRouteSpec[];
  web_origins?: string[];
  local_calls_per_hour?: number;
  spend_alert_credits_per_day?: number;
}

export interface ClientAppSdkInfo {
  sdk: string;
  install: string;
  setup?: string;
  start_code: string;
  call_code?: string;
}

export interface ClientAppCallRef {
  call: string;
  method: string;
}

export interface ClientAppTodayStats {
  calls: number;
  errors: number;
  errors_by_reason?: Record<string, number>;
  credits_spent: number;
}

export interface ClientAppsListOutput {
  apps?: ClientAppOut[];
  next_cursor?: string;
  app?: ClientAppOut;
  sdks?: ClientAppSdkInfo[];
  calls?: ClientAppCallRef[];
  today?: ClientAppTodayStats;
  credits_left?: number;
  add_credits_url?: string;
  guide_url?: string;
  dashboard_url?: string;
}

export interface ClientAppCreateParams {
  request_id?: string;
  name: string;
  platform?: ClientAppPlatform | string;
  routes: ClientAppRouteSpec[];
  web_origins?: string[];
}

export interface ClientAppCreateOutput {
  app_id: string;
  sdks?: ClientAppSdkInfo[];
  calls?: ClientAppCallRef[];
  credits_left?: number;
  add_credits_url?: string;
  guide_url?: string;
  dashboard_url?: string;
}

export interface McpBridgeResult<T = unknown> {
  status: number;
  content_type?: string;
  body: T;
  body_encoding: "json" | "text" | "base64" | "none" | string;
  body_bytes: number;
  truncated: boolean;
  body_note?: string;
  request_id?: string;
  error?: { code?: string; message?: string };
}

export interface MonitorTarget {
  vendor: string;
  path: string;
  method?: "GET" | "POST" | string;
  query?: Record<string, unknown>;
  body?: Record<string, unknown>;
  headers?: Record<string, string>;
}

export interface MonitorSchedule {
  interval_seconds?: number;
  kind?: "once_at" | string;
  run_at?: number;
}

export interface MonitorDiff {
  mode: "sha256" | "jsonpath" | string;
  paths?: string[];
}

export interface MonitorWebhook {
  url: string;
  secret?: string;
}

export interface MonitorCreateParams {
  name: string;
  target: MonitorTarget;
  schedule: MonitorSchedule;
  diff?: MonitorDiff;
  webhook: MonitorWebhook;
  active?: boolean;
}

export interface MonitorUpdateParams {
  monitor_id: string;
  name: string;
  target: MonitorTarget;
  schedule: MonitorSchedule;
  diff?: MonitorDiff;
  webhook?: MonitorWebhook;
  active?: boolean;
  trigger_route?: Record<string, unknown>;
  alert_on_failure?: boolean;
  save_run_history?: boolean;
}

export interface WebsetCreateParams {
  name: string;
  kind?: WebsetKind | string;
  rows: Array<Record<string, unknown>>;
  target?: Record<string, unknown>;
  mapping?: Array<Record<string, unknown>>;
  extract?: Record<string, unknown>;
  concurrency?: number;
  max_cost_credits?: number;
}

export interface WebsetResultsParams {
  webset_id: string;
  offset?: number;
  limit?: number;
  export?: WebsetExportFormat | string;
}

export interface McpExtractUrlParams {
  url?: string;
  urls?: string[];
  format?: HtmlOutputFormat | string;
  render?: RenderMode | string;
  selector?: string;
  proxy_type?: string;
  country?: string;
  cap_bytes?: number;
  hostname?: string;
  username?: string;
  password?: string;
}

export interface ImportSpecParams {
  content: string;
  kind?: ImportKind | "" | string;
}

export interface ApiListingCreateParams {
  name: string;
  short_title: string;
  version: string;
  about: string;
  category: string;
  tags: string[];
  pay_as_you_go_price: number;
  status: ApiListingStatus | string;
  is_active: boolean;
  datasource_type?: string;
  datasource_value?: string;
  custom_http_routes?: Array<Record<string, unknown>>;
  datasource_tables?: Array<Record<string, unknown>>;
  datasource_airtable_token?: string;
  trial_enabled?: boolean;
  trial_requests?: number;
  rate_limits?: Array<Record<string, unknown>>;
  plans?: Array<Record<string, unknown>>;
  active_plan_index?: number;
}

export interface AccountStatusParams {
  tz?: string;
  include_analytics?: boolean;
  days?: number;
  start_date?: string;
}

export interface PricingCatalogParams {
  country?: string;
}

export interface WebsetCountsSummary {
  total: number;
  done: number;
  ok: number;
  failed: number;
  skipped: number;
}

export interface CatalogRestSearchParams {
  q?: string;
  category?: string;
  datasource_type?: DatasourceType | string;
  limit?: number;
}

export interface WebsetRowsParams {
  offset?: number;
  limit?: number;
}

export interface WebsetExportDescriptor {
  url?: string;
  status?: string;
  format?: string;
  webset_id?: string;
  retry_after?: number;
}

export interface WebsetResumeParams {
  max_cost_credits?: number | null;
}

export interface AutomationRunsParams {
  automation_id?: string;
  limit?: number;
}

export interface ClientAppAddParams {
  app_id: string;
  routes?: ClientAppRouteSpec[];
  web_origins?: string[];
}

export interface ClientAppUpdateParams {
  app_id: string;
  remove_web_origins?: string[];
  remove_routes?: ClientAppRouteSpec[];
  paused?: boolean;
  local_calls_per_hour?: number;
  spend_alert_credits_per_day?: number;
}

export interface ClientAppMutationOutput {
  app: ClientAppOut;
}

export interface ClientAppCallParams {
  app_id: string;
  vendor: string;
  path: string;
  method?: HttpMethod | string;
  query?: Record<string, string | number | boolean | undefined | null>;
  body?: unknown;
}

export function validateBaseUrl(raw?: string, allowInsecureLocalhost = false): string {
  const input = (raw ?? DEFAULT_BASE_URL).trim();
  if (!input) {
    return DEFAULT_BASE_URL;
  }
  let parsed: URL;
  try {
    parsed = new URL(input);
  } catch {
    throw new ApiClayError("INVALID_BASE_URL", `Invalid ApiClay base URL: ${input}`);
  }
  if (parsed.username || parsed.password) {
    throw new ApiClayError("INVALID_BASE_URL", "Base URL must not embed credentials");
  }
  if (parsed.search || parsed.hash) {
    throw new ApiClayError("INVALID_BASE_URL", "Base URL must not include query or fragment");
  }
  const isLocal = parsed.hostname === "localhost" || parsed.hostname === "127.0.0.1";
  if (parsed.protocol !== "https:" && !(allowInsecureLocalhost && parsed.protocol === "http:" && isLocal)) {
    throw new ApiClayError("INVALID_BASE_URL", "Base URL must use https://");
  }
  return `${parsed.origin}${parsed.pathname}`.replace(/\/+$/, "");
}

function assertFiniteNumber(value: unknown, field: string, integerOnly = false): number {
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new ApiClayError("INVALID_NUMBER", `${field} must be a finite number`);
  }
  if (integerOnly && !Number.isInteger(value)) {
    throw new ApiClayError("INVALID_NUMBER", `${field} must be an integer`);
  }
  return value;
}

function validateSafeUrlSegment(raw: string, code: string, label: string): string {
  const trimmed = raw.trim();
  if (!trimmed) {
    throw new ApiClayError(code, `${label} is required`);
  }
  if (
    CONTROL_CHAR_RE.test(trimmed) ||
    /\s/.test(trimmed) ||
    trimmed.includes("/") ||
    trimmed.includes("\\") ||
    trimmed.includes("?") ||
    trimmed.includes("#")
  ) {
    throw new ApiClayError(code, `${label} contains unsafe URL characters`);
  }
  let decoded: string;
  try {
    decoded = decodeURIComponent(trimmed);
  } catch {
    throw new ApiClayError(code, `${label} contains malformed percent-encoding`);
  }
  if (
    decoded === "." ||
    decoded === ".." ||
    decoded.includes("/") ||
    decoded.includes("\\") ||
    CONTROL_CHAR_RE.test(decoded)
  ) {
    throw new ApiClayError(code, `${label} contains unsafe path traversal characters`);
  }
  return trimmed;
}

export function validateVendor(raw: string): string {
  return validateSafeUrlSegment(raw, "INVALID_VENDOR", "Vendor");
}

export function validateClientAppVendor(raw: string): string {
  return validateSafeUrlSegment(raw, "INVALID_VENDOR", "Client App vendor");
}

export function validateBridgeId(raw: string, label = "ID"): string {
  return validateSafeUrlSegment(raw, "INVALID_ID", label);
}

export function validateRequestId(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) throw new ApiClayError("INVALID_REQUEST_ID", "X-Request-ID cannot be empty");
  return validateHeaderValue("X-Request-ID", trimmed);
}

export function validateWaitUntil(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) throw new ApiClayError("INVALID_WAIT_UNTIL", "X-ApiClay-Wait-Until cannot be empty");
  return validateHeaderValue("X-ApiClay-Wait-Until", trimmed);
}

export function validateImportKind(raw?: string): string | undefined {
  if (raw === undefined) return undefined;
  const trimmed = raw.trim();
  return trimmed ? trimmed : undefined;
}

export function normalizeRoutePath(rawPath: string): string {
  const trimmed = rawPath.trim();
  if (!trimmed) {
    throw new ApiClayError("INVALID_PATH", "Route path is required");
  }
  if (CONTROL_CHAR_RE.test(trimmed)) {
    throw new ApiClayError("INVALID_PATH", "Route path must not contain control characters");
  }
  if (trimmed.includes("\\") || trimmed.includes("?") || trimmed.includes("#")) {
    throw new ApiClayError("INVALID_PATH", "Route path must not contain backslashes, query strings, or fragments");
  }
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)) {
    throw new ApiClayError("INVALID_PATH", "Route path must be relative, not a full URL");
  }
  const rawSegments = trimmed.replace(/^\/+|\/+$/g, "").split("/");
  if (rawSegments.length === 0 || rawSegments.some((s) => s.length === 0)) {
    throw new ApiClayError("INVALID_PATH", "Route path must not contain empty segments");
  }
  const encoded: string[] = [];
  for (const seg of rawSegments) {
    let decoded: string;
    try {
      decoded = decodeURIComponent(seg);
    } catch {
      throw new ApiClayError("INVALID_PATH", `Malformed percent-encoding in route segment: ${seg}`);
    }
    if (
      decoded === "." ||
      decoded === ".." ||
      decoded.includes("/") ||
      decoded.includes("\\") ||
      CONTROL_CHAR_RE.test(decoded)
    ) {
      throw new ApiClayError("INVALID_PATH", `Unsafe path segment rejected: ${seg}`);
    }
    encoded.push(encodeURIComponent(decoded));
  }
  return encoded.join("/");
}

export function validateMethod(raw?: string): string {
  const method = (raw ?? "GET").trim().toUpperCase();
  if (!HTTP_METHOD_TOKEN_RE.test(method)) {
    throw new ApiClayError("INVALID_METHOD", `Invalid HTTP method token: ${method}`);
  }
  return method;
}

export function validateHttpUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) {
    throw new ApiClayError("INVALID_URL", "Target URL is required");
  }
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    throw new ApiClayError("INVALID_URL", `Invalid URL: ${trimmed}`);
  }
  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new ApiClayError("INVALID_URL", "Target URL must use http:// or https://");
  }
  return parsed.toString();
}

export function validateHeaderValue(name: string, value: string): string {
  if (!HEADER_NAME_RE.test(name)) {
    throw new ApiClayError("INVALID_HEADER", `Invalid header name: ${name}`);
  }
  if (CONTROL_CHAR_RE.test(value)) {
    throw new ApiClayError("INVALID_HEADER", `Header "${name}" contains illegal control characters`);
  }
  return value;
}

export function normalizeProxyConfig(raw: string | Record<string, unknown>): {
  jsonString: string;
  object: Record<string, unknown>;
} {
  let obj: unknown;
  if (typeof raw === "string") {
    const trimmed = raw.trim();
    if (!trimmed) {
      throw new ApiClayError("INVALID_PROXY_CONFIG", "X-Proxy-Config is required for URL extraction");
    }
    try {
      obj = JSON.parse(trimmed);
    } catch {
      throw new ApiClayError("INVALID_PROXY_CONFIG", "X-Proxy-Config must be valid JSON");
    }
  } else {
    obj = raw;
  }
  if (!obj || typeof obj !== "object" || Array.isArray(obj)) {
    throw new ApiClayError("INVALID_PROXY_CONFIG", "Proxy config must be a JSON object");
  }
  const record = obj as Record<string, unknown>;
  const jsonString = JSON.stringify(record);
  validateHeaderValue("X-Proxy-Config", jsonString);
  return { jsonString, object: record };
}

export function validateClientAppId(raw: string): string {
  const trimmed = raw.trim();
  if (trimmed.startsWith("apiclay_")) {
    throw new ApiClayError(
      "SECRET_KEY_IN_CLIENT_APP",
      "Never use a secret apiclay_* API key in @apiclay/web Client App snippets. Create a public App ID (app_...) at https://apiclay.com/dashboard/client-apps.",
    );
  }
  if (!APP_ID_RE.test(trimmed)) {
    throw new ApiClayError("INVALID_APP_ID", 'Client App ID must start with "app_" (e.g. "app_YOUR_WEB_ID")');
  }
  return trimmed;
}

export function validateClientAppRequestId(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed || CONTROL_CHAR_RE.test(trimmed)) {
    throw new ApiClayError("INVALID_REQUEST_ID", "request_id must be a non-empty string without control characters");
  }
  return trimmed;
}

export function generateClientAppRequestId(): string {
  const rand =
    typeof globalThis.crypto?.randomUUID === "function"
      ? globalThis.crypto.randomUUID().replace(/-/g, "")
      : `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 12)}`;
  return `ca_${rand}`.slice(0, 40);
}

export function validateWebOrigin(raw: string): string {
  const trimmed = raw.trim().replace(/\/+$/, "");
  if (!trimmed || CONTROL_CHAR_RE.test(trimmed) || /\s/.test(trimmed)) {
    throw new ApiClayError(
      "INVALID_WEB_ORIGIN",
      `Web origin must be a non-empty origin without whitespace or control characters: ${raw}`,
    );
  }
  return trimmed;
}

export function normalizeClientAppRouteTemplatePath(rawPath: string): string {
  const trimmed = rawPath.trim();
  if (!trimmed) {
    throw new ApiClayError("INVALID_PATH", "Client App route path is required");
  }
  if (CONTROL_CHAR_RE.test(trimmed) || /\s/.test(trimmed) || /[\\?#]/.test(trimmed)) {
    throw new ApiClayError("INVALID_PATH", "Client App route path contains illegal characters");
  }
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)) {
    throw new ApiClayError("INVALID_PATH", "Client App route path must be relative, not a full URL");
  }
  const stripped = trimmed.replace(/^\/+|\/+$/g, "");
  if (!stripped) {
    throw new ApiClayError("INVALID_PATH", "Client App route path is required");
  }
  const segments = stripped.split("/");
  for (const seg of segments) {
    if (!seg || seg === "." || seg === "..") {
      throw new ApiClayError("INVALID_PATH", `Unsafe Client App route segment rejected: ${seg}`);
    }
    let decoded = seg;
    try {
      decoded = decodeURIComponent(seg);
    } catch {
      throw new ApiClayError("INVALID_PATH", `Malformed percent-encoding in segment: ${seg}`);
    }
    if (
      decoded === "." ||
      decoded === ".." ||
      decoded.includes("/") ||
      decoded.includes("\\") ||
      CONTROL_CHAR_RE.test(decoded)
    ) {
      throw new ApiClayError("INVALID_PATH", `Unsafe Client App route segment rejected: ${seg}`);
    }
  }
  return `/${segments.join("/")}`;
}

export function normalizeClientAppRoutes(routes: ClientAppRouteSpec[]): Array<{
  vendor: string;
  method: string;
  path: string;
}> {
  if (!Array.isArray(routes) || routes.length === 0) {
    throw new ApiClayError("INVALID_ROUTES", "At least one route is required");
  }
  return routes.map((r) => {
    const vendor = validateClientAppVendor(r.vendor);
    const method = validateMethod(r.method);
    const formattedPath = normalizeClientAppRouteTemplatePath(r.path);
    return { vendor, method, path: formattedPath };
  });
}

export function normalizeWebOrigins(origins: string[]): string[] {
  return origins
    .map((o) => o.trim())
    .filter((o) => o.length > 0)
    .map((o) => validateWebOrigin(o));
}

export function parseClientAppRoutesText(raw: string): ClientAppRouteSpec[] {
  const specs: ClientAppRouteSpec[] = [];
  for (const part of raw.split(/[\r\n,]+/)) {
    const trimmed = part.trim();
    if (!trimmed) continue;
    const pieces = trimmed.split(/\s+/);
    let method = "GET";
    let target = trimmed;
    if (pieces.length === 2) {
      method = pieces[0].toUpperCase();
      target = pieces[1];
    } else if (pieces.length > 2) {
      throw new ApiClayError("INVALID_ROUTES", `Invalid route "${trimmed}". Use "METHOD vendor/path".`);
    }
    const slash = target.indexOf("/");
    if (slash <= 0 || slash === target.length - 1) {
      throw new ApiClayError("INVALID_ROUTES", `Invalid route "${target}". Use "vendor/path".`);
    }
    specs.push({ method, vendor: target.slice(0, slash), path: target.slice(slash + 1) });
  }
  if (specs.length === 0) {
    throw new ApiClayError("INVALID_ROUTES", "Enter at least one route as METHOD vendor/path");
  }
  return specs;
}

export function isTextContentType(contentType?: string): boolean {
  const clean = (contentType ?? "").split(";")[0].trim();
  if (!clean) return true;
  return TEXT_CONTENT_TYPE_RE.test(clean);
}

export function isNotFoundError(err: unknown): boolean {
  if (err instanceof ApiClayError) {
    if (err.isNotFound) return true;
    if (/^(NOT_OWNER:|SOURCE_UNAVAILABLE:\s*API not found)/i.test(err.message)) return true;
  }
  return false;
}

export function generateWebhookSecret(): string {
  const bytes = new Uint8Array(32);
  globalThis.crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
}

export function normalizeStartDate(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  const match = /^(\d{4}-\d{2}-\d{2})(?:$|[T ])/.exec(trimmed);
  return match ? match[1] : trimmed;
}

export function formatUnixTimestampsDeep<T>(value: T): T {
  const walk = (node: unknown): unknown => {
    if (Array.isArray(node)) return node.map(walk);
    if (!node || typeof node !== "object") return node;
    const out: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(node as Record<string, unknown>)) {
      if (USER_DATA_TIMESTAMP_SKIP_KEYS.has(key)) {
        out[key] = val;
      } else if (
        key.endsWith("_at") &&
        typeof val === "number" &&
        Number.isFinite(val) &&
        val >= 1_000_000_000 &&
        val <= 9_999_999_999
      ) {
        out[key] = new Date(val * 1000).toISOString();
      } else {
        out[key] = walk(val);
      }
    }
    return out;
  };
  return walk(value) as T;
}

export function parseStringListInput(raw: string): string[] {
  const trimmed = raw.trim();
  if (!trimmed) return [];
  if (trimmed.startsWith("[")) {
    try {
      const parsed = JSON.parse(trimmed) as unknown;
      if (Array.isArray(parsed)) {
        return parsed.map((item) => String(item).trim()).filter(Boolean);
      }
    } catch {
      // Fall through to delimiter split
    }
  }
  return trimmed
    .split(/[\r\n,]+/)
    .map((item) => item.trim())
    .filter(Boolean);
}

export function validateOwnProxyHostname(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) {
    throw new ApiClayError("INVALID_PROXY_CONFIG", "Proxy hostname is required (expected host:port, without http://).");
  }
  if (CONTROL_CHAR_RE.test(trimmed) || /\s/.test(trimmed)) {
    throw new ApiClayError("INVALID_PROXY_CONFIG", "Proxy hostname must not contain spaces or control characters.");
  }
  if (/^[a-zA-Z][a-zA-Z0-9+.-]*:\/\//.test(trimmed)) {
    throw new ApiClayError("INVALID_PROXY_CONFIG", "Proxy hostname must be host:port without http:// or https://.");
  }
  if (trimmed.includes("@") || trimmed.includes("/") || trimmed.includes("?") || trimmed.includes("#")) {
    throw new ApiClayError(
      "INVALID_PROXY_CONFIG",
      "Proxy hostname must be host:port only. Put username and password in their dedicated preferences.",
    );
  }
  const lastColon = trimmed.lastIndexOf(":");
  if (lastColon <= 0 || lastColon === trimmed.length - 1) {
    throw new ApiClayError(
      "INVALID_PROXY_CONFIG",
      "Proxy hostname must include a port (for example proxy.example.com:8080).",
    );
  }
  const host = trimmed.slice(0, lastColon);
  const portRaw = trimmed.slice(lastColon + 1);
  if (!/^\d{1,5}$/.test(portRaw)) {
    throw new ApiClayError("INVALID_PROXY_CONFIG", "Proxy port must be a number between 1 and 65535.");
  }
  const port = Number.parseInt(portRaw, 10);
  if (port < 1 || port > 65535 || !host) {
    throw new ApiClayError("INVALID_PROXY_CONFIG", "Proxy port must be between 1 and 65535.");
  }
  return `${host.toLowerCase()}:${port}`;
}

export function inferBinaryExtension(contentType: string): string {
  const mime = contentType.split(";")[0].trim().toLowerCase();
  if (mime === "image/png") return "png";
  if (mime === "image/jpeg") return "jpg";
  if (mime === "image/gif") return "gif";
  if (mime === "image/webp") return "webp";
  if (mime === "application/pdf") return "pdf";
  return "bin";
}

export function ownProxyFromPreferences(prefs: Partial<ApiClayPreferences>): OwnProxyCredentials | undefined {
  const hostname = prefs.proxyHostname?.trim();
  if (!hostname) return undefined;
  return {
    hostname,
    username: prefs.proxyUsername?.trim() || undefined,
    password: prefs.proxyPassword || undefined,
  };
}

export function buildOwnProxyConfig(creds: OwnProxyCredentials): Record<string, string> {
  const hostname = validateOwnProxyHostname(creds.hostname);
  const out: Record<string, string> = { hostname };
  if (creds.username?.trim()) {
    out.username = validateHeaderValue("X-Proxy-Config", creds.username.trim());
  }
  if (creds.password) {
    out.password = validateHeaderValue("X-Proxy-Config", creds.password);
  }
  return out;
}

export function attachOwnProxyIfHostMatches(
  rawProxy: string | Record<string, unknown> | undefined,
  savedOwnProxy?: OwnProxyCredentials | null,
  useOwnProxy = false,
): string | Record<string, unknown> | undefined {
  if (!useOwnProxy) {
    return rawProxy;
  }
  if (!savedOwnProxy?.hostname?.trim()) {
    throw new ApiClayError(
      "MISSING_OWN_PROXY",
      "No own proxy configured. Set Own Proxy Host:Port in Raycast Extension Preferences.",
    );
  }
  if (!rawProxy || (typeof rawProxy === "string" && !rawProxy.trim())) {
    return buildOwnProxyConfig(savedOwnProxy);
  }
  const normalized = normalizeProxyConfig(rawProxy).object;
  if ("apiclay" in normalized) {
    throw new ApiClayError(
      "INVALID_PROXY_CONFIG",
      "Cannot combine an ApiClay managed proxy pool with own-proxy credentials. Clear Proxy Settings JSON or uncheck 'Use my own proxy'.",
    );
  }
  const savedHost = validateOwnProxyHostname(savedOwnProxy.hostname);
  const targetHost = typeof normalized.hostname === "string" ? validateOwnProxyHostname(normalized.hostname) : "";
  if (targetHost !== savedHost) {
    throw new ApiClayError(
      "PROXY_HOST_MISMATCH",
      `Saved own-proxy credentials only apply to ${savedHost} and will not be sent to a different host.`,
    );
  }
  const merged: Record<string, unknown> = { ...normalized, hostname: savedHost };
  if (!merged.username && savedOwnProxy.username?.trim()) merged.username = savedOwnProxy.username.trim();
  if (!merged.password && savedOwnProxy.password) merged.password = savedOwnProxy.password;
  return merged;
}

export function extractWebsetCounts(raw: Record<string, unknown>): WebsetCountsSummary | undefined {
  const counts = raw.counts;
  if (!counts || typeof counts !== "object" || Array.isArray(counts)) {
    return undefined;
  }
  const c = counts as Record<string, unknown>;
  return {
    total: typeof c.total === "number" ? c.total : 0,
    done: typeof c.done === "number" ? c.done : 0,
    ok: typeof c.ok === "number" ? c.ok : 0,
    failed: typeof c.failed === "number" ? c.failed : 0,
    skipped: typeof c.skipped === "number" ? c.skipped : 0,
  };
}

export function classifyResourceStatusTone(status: string): "green" | "orange" | "blue" | "red" | "secondary" {
  const s = status.trim().toLowerCase();
  if (s === "active" || s === "done" || s === "ok" || s === "succeeded") return "green";
  if (s === "paused") return "orange";
  if (s === "running" || s === "queued" || s === "pending" || s === "in_progress") return "blue";
  if (s === "failed" || s === "cancelled" || s === "canceled" || s === "error") return "red";
  return "secondary";
}

function assertNoBodyOnGetOrHead(method: string, body: unknown): void {
  if (method !== "GET" && method !== "HEAD") return;
  if (body === undefined || body === null) return;
  if (typeof body === "string" && body.trim() === "") return;
  throw new ApiClayError(
    "BODY_NOT_ALLOWED_FOR_GET",
    `Request body cannot be sent with ${method}. Choose another HTTP method, or clear the body.`,
  );
}

export function parseJsonObjectInput(raw: string | undefined, fieldLabel: string): Record<string, unknown> | undefined {
  const trimmed = raw?.trim() ?? "";
  if (!trimmed) {
    return undefined;
  }
  let parsed: unknown;
  try {
    parsed = JSON.parse(trimmed);
  } catch {
    throw new ApiClayError(
      "INVALID_JSON",
      `${fieldLabel} must be valid JSON. Check for unescaped quotes or line breaks inside string values.`,
    );
  }
  if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
    throw new ApiClayError("INVALID_JSON", `${fieldLabel} must be a JSON object (for example {"key": "value"}).`);
  }
  return parsed as Record<string, unknown>;
}

export function parseJsonValueInput(raw: string | undefined, fieldLabel: string): unknown {
  const trimmed = raw?.trim() ?? "";
  if (!trimmed) {
    return undefined;
  }
  try {
    return JSON.parse(trimmed);
  } catch {
    throw new ApiClayError(
      "INVALID_JSON",
      `${fieldLabel} must be valid JSON. Check for unescaped quotes or line breaks inside string values.`,
    );
  }
}

export function buildGatewayUrl(
  baseUrl: string,
  vendor: string,
  routePath: string,
  query?: Record<string, string | number | boolean | undefined | null>,
  allowInsecureLocalhost = false,
): string {
  const safeBase = validateBaseUrl(baseUrl, allowInsecureLocalhost);
  const safeVendor = validateVendor(vendor);
  const safePath = normalizeRoutePath(routePath);
  const url = new URL(`${safeBase}${GATEWAY_API_PREFIX}/${encodeURIComponent(safeVendor)}/${safePath}`);
  if (query) {
    for (const [k, v] of Object.entries(query)) {
      if (v !== undefined && v !== null) {
        url.searchParams.set(k, String(v));
      }
    }
  }
  return url.toString();
}

export function buildExtractUrl(baseUrl: string, targetUrl: string, allowInsecureLocalhost = false): string {
  const safeBase = validateBaseUrl(baseUrl, allowInsecureLocalhost);
  const safeTarget = validateHttpUrl(targetUrl);
  const url = new URL(`${safeBase}${EXTRACT_ROUTE_PATH}`);
  url.searchParams.set("url", safeTarget);
  return url.toString();
}

export function buildMcpUrl(baseUrl: string, allowInsecureLocalhost = false): string {
  return `${validateBaseUrl(baseUrl, allowInsecureLocalhost)}${MCP_ENDPOINT_PATH}`;
}

export function buildControlHeaders(
  options: ControlHeaderOptions,
  _scope: "route" | "extract" = "extract",
): Record<string, string> {
  const headers: Record<string, string> = {};
  if (options.htmlFormat && options.htmlFormat.trim() !== "") {
    headers["X-ApiClay-Html"] = validateHeaderValue("X-ApiClay-Html", options.htmlFormat.trim());
  }
  if (options.htmlSelector && options.htmlSelector.trim() !== "") {
    headers["X-ApiClay-Html-Selector"] = validateHeaderValue("X-ApiClay-Html-Selector", options.htmlSelector.trim());
  }
  if (options.renderMode && options.renderMode.trim() !== "") {
    headers["X-ApiClay-Render"] = validateHeaderValue("X-ApiClay-Render", options.renderMode.trim());
  }
  if (options.browserEngine && options.browserEngine.trim() !== "") {
    const engine = options.browserEngine.trim().toLowerCase();
    if (engine !== "auto") {
      throw new ApiClayError("INVALID_BROWSER_ENGINE", 'browserEngine must be "auto"');
    }
    headers["X-ApiClay-Browser"] = engine;
  }
  if (options.waitUntil && options.waitUntil.trim() !== "") {
    headers["X-ApiClay-Wait-Until"] = validateWaitUntil(options.waitUntil);
  }
  if (options.evalJs && options.evalJs.trim() !== "") {
    headers["X-ApiClay-Eval"] = validateHeaderValue("X-ApiClay-Eval", options.evalJs.trim());
  }
  if (options.interceptUrl && options.interceptUrl.trim() !== "") {
    headers["X-ApiClay-Intercept-Url"] = validateHeaderValue("X-ApiClay-Intercept-Url", options.interceptUrl.trim());
  }
  if (options.extractSpec !== undefined && options.extractSpec !== "") {
    const specObj =
      typeof options.extractSpec === "string"
        ? parseJsonObjectInput(options.extractSpec, "X-ApiClay-Extract")
        : options.extractSpec;
    if (specObj && typeof specObj === "object" && !Array.isArray(specObj)) {
      headers["X-ApiClay-Extract"] = validateHeaderValue("X-ApiClay-Extract", JSON.stringify(specObj));
    } else if (specObj !== undefined) {
      throw new ApiClayError("INVALID_EXTRACT_SPEC", "X-ApiClay-Extract must be a JSON object");
    }
  }
  if (options.proxyConfig !== undefined && options.proxyConfig !== "") {
    headers["X-Proxy-Config"] = normalizeProxyConfig(options.proxyConfig).jsonString;
  }
  if (options.requestId && options.requestId.trim() !== "") {
    headers["X-Request-ID"] = validateRequestId(options.requestId);
  }
  if (options.asyncMode) {
    headers["X-ApiClay-Async"] = "true";
  }
  return headers;
}

export function extractResponseBillingHeaders(headers: Record<string, string>): BillingMetadata {
  const lower: Record<string, string> = {};
  for (const [k, v] of Object.entries(headers)) {
    lower[k.toLowerCase()] = v;
  }
  const billing: BillingMetadata = {};
  if (lower["x-apiclay-extract-cost"]) billing.extractCost = lower["x-apiclay-extract-cost"];
  if (lower["x-apiclay-browser-fee"]) billing.browserFee = lower["x-apiclay-browser-fee"];
  if (lower["x-apiclay-proxy-fee"]) billing.proxyFee = lower["x-apiclay-proxy-fee"];
  if (lower["x-apiclay-data-bytes"]) billing.dataBytes = lower["x-apiclay-data-bytes"];
  return billing;
}

export function normalizeMcpQuery(query?: Record<string, unknown>): Record<string, string> | undefined {
  if (query === undefined) {
    return undefined;
  }
  if (!query || typeof query !== "object" || Array.isArray(query)) {
    throw new ApiClayError("INVALID_QUERY", "MCP query must be a plain JSON object");
  }
  const out: Record<string, string> = {};
  for (const [k, v] of Object.entries(query)) {
    if (v === undefined || v === null) {
      continue;
    }
    if (typeof v === "object") {
      throw new ApiClayError("INVALID_QUERY", `MCP query value for "${k}" must be a string, number, or boolean`);
    }
    out[k] = String(v);
  }
  return Object.keys(out).length > 0 ? out : undefined;
}

export function validateMcpBodyObject(body: unknown): Record<string, unknown> {
  if (!body || typeof body !== "object" || Array.isArray(body)) {
    throw new ApiClayError("INVALID_BODY", "MCP body must be a plain JSON object");
  }
  return body as Record<string, unknown>;
}

export function buildMcpRequest(
  method: string,
  params: Record<string, unknown> | undefined,
  id: number | string,
): McpRpcRequest {
  const payload: McpRpcRequest = { jsonrpc: "2.0", id, method };
  if (params !== undefined) {
    payload.params = params;
  }
  return payload;
}

export function parseMcpToolResponse<T>(rpc: McpRpcResponse<McpToolResult>): T {
  if (rpc.error) {
    throw new ApiClayError("MCP_RPC_ERROR", rpc.error.message, rpc.error.code, rpc.error.data);
  }
  const toolResult = rpc.result;
  if (!toolResult || typeof toolResult !== "object") {
    throw new ApiClayError("MCP_INVALID_RESPONSE", "MCP response is missing a result payload");
  }

  let parsedPayload: unknown = toolResult.structuredContent;
  if (parsedPayload === undefined && Array.isArray(toolResult.content)) {
    const textBlock = toolResult.content.find((b) => b.type === "text" && typeof b.text === "string");
    if (textBlock?.text) {
      try {
        parsedPayload = JSON.parse(textBlock.text);
      } catch {
        parsedPayload = textBlock.text;
      }
    }
  }

  if (toolResult.isError) {
    const payloadObj =
      parsedPayload && typeof parsedPayload === "object" && !Array.isArray(parsedPayload)
        ? (parsedPayload as Record<string, unknown>)
        : undefined;
    const rawError = payloadObj?.error;
    const errObj =
      rawError && typeof rawError === "object" && !Array.isArray(rawError)
        ? (rawError as Record<string, unknown>)
        : undefined;
    const code =
      (typeof errObj?.code === "string" && errObj.code.trim() ? errObj.code.trim() : undefined) ??
      (typeof payloadObj?.code === "string" && payloadObj.code.trim() ? payloadObj.code.trim() : undefined) ??
      (typeof rawError === "string" && rawError.trim() && !/\s/.test(rawError.trim()) ? rawError.trim() : undefined) ??
      "MCP_TOOL_ERROR";
    const message =
      (typeof errObj?.message === "string" && errObj.message.trim() ? errObj.message : undefined) ??
      (typeof payloadObj?.message === "string" && payloadObj.message.trim() ? payloadObj.message : undefined) ??
      (typeof rawError === "string" && rawError.trim() ? rawError : undefined) ??
      (typeof parsedPayload === "string" && parsedPayload.trim().length > 0 ? parsedPayload : undefined) ??
      "MCP tool call failed";
    throw new ApiClayError(code, message, 0, parsedPayload);
  }

  return parsedPayload as T;
}

export function parseNdjsonLines<T = BatchExtractLine>(rawText: string): T[] {
  const out: T[] = [];
  for (const line of rawText.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    try {
      out.push(JSON.parse(trimmed) as T);
    } catch {
      throw new ApiClayError("INVALID_NDJSON", `Failed to parse NDJSON line: ${trimmed.slice(0, 120)}`);
    }
  }
  return out;
}

function headersToRecord(headers: Headers): Record<string, string> {
  const out: Record<string, string> = {};
  headers.forEach((v, k) => {
    out[k] = v;
  });
  return out;
}

export class ApiClayClient {
  private readonly apiKey: string;
  private readonly baseUrl: string;
  private readonly timeoutMs: number;
  private readonly allowInsecureLocalhost: boolean;
  private readonly fetchImpl: FetchLike;
  private nextRpcId: number;

  constructor(config: ApiClayClientConfig) {
    const key = config.apiKey?.trim() ?? "";
    if (!key) {
      throw new ApiClayError(
        "MISSING_API_KEY",
        "ApiClay API key is missing. Configure it in Raycast Extension Preferences.",
      );
    }
    validateHeaderValue("Authorization", `Bearer ${key}`);
    this.apiKey = key;
    this.allowInsecureLocalhost = Boolean(config.allowInsecureLocalhost);
    this.baseUrl = validateBaseUrl(config.baseUrl, this.allowInsecureLocalhost);
    this.timeoutMs = config.timeoutMs ?? 120_000;
    this.fetchImpl = config.fetchImpl ?? globalThis.fetch.bind(globalThis);
    this.nextRpcId = 1;
  }

  getBaseUrl(): string {
    return this.baseUrl;
  }

  private async fetchWithTimeout<T>(
    url: string,
    init: RequestInit,
    consume: (res: Response) => Promise<T>,
  ): Promise<T> {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), this.timeoutMs);
    try {
      const res = await this.fetchImpl(url, { ...init, redirect: "manual", signal: controller.signal });
      return await consume(res);
    } catch (err) {
      if (err instanceof ApiClayError) {
        throw err;
      }
      if (err instanceof Error && err.name === "AbortError") {
        throw new ApiClayError("REQUEST_TIMEOUT", `Request timed out after ${this.timeoutMs} ms`);
      }
      throw new ApiClayError("NETWORK_ERROR", err instanceof Error ? err.message : "Network error");
    } finally {
      clearTimeout(timer);
    }
  }

  private async mcpRpc<T>(method: string, params?: Record<string, unknown>): Promise<McpRpcResponse<T>> {
    const rpcBody = buildMcpRequest(method, params, this.nextRpcId++);
    const { res, rawText } = await this.fetchWithTimeout(
      buildMcpUrl(this.baseUrl, this.allowInsecureLocalhost),
      {
        method: "POST",
        headers: {
          Authorization: `Bearer ${this.apiKey}`,
          "Content-Type": "application/json",
          Accept: "application/json",
          "MCP-Protocol-Version": MCP_PROTOCOL_VERSION,
        },
        body: JSON.stringify(rpcBody),
      },
      async (response) => ({ res: response, rawText: await response.text() }),
    );
    let parsed: McpRpcResponse<T>;
    try {
      parsed = JSON.parse(rawText) as McpRpcResponse<T>;
    } catch {
      const isAuth = res.status === 401;
      throw new ApiClayError(
        isAuth ? "AUTH_FAILED" : "MCP_HTTP_ERROR",
        isAuth
          ? `ApiClay rejected your API key (HTTP ${res.status}). Check your API key in Raycast Extension Preferences.`
          : rawText || `MCP request failed with HTTP ${res.status}`,
        res.status,
      );
    }
    const hasRpcErrorObject = Boolean(
      parsed && typeof parsed === "object" && parsed.error && typeof parsed.error === "object",
    );
    if (!res.ok && !hasRpcErrorObject) {
      const errObj = parsed as unknown as { error?: string; code?: string; message?: string };
      const ownCode = typeof errObj.code === "string" && errObj.code === errObj.error ? errObj.code : undefined;
      if (ownCode === "AUTH_FAILED" || res.status === 401) {
        throw new ApiClayError(
          "AUTH_FAILED",
          `ApiClay rejected your API key (HTTP ${res.status})${errObj.message ? `: ${errObj.message}` : ". Check your API key in Raycast Extension Preferences."}`,
          res.status,
          parsed,
        );
      }
      if (ownCode === "INSUFFICIENT_BALANCE" || res.status === 402) {
        throw new ApiClayError(
          "INSUFFICIENT_BALANCE",
          `Your ApiClay account does not have enough credits (HTTP 402)${errObj.message ? `: ${errObj.message}` : ". Add credits at https://apiclay.com/dashboard."}`,
          res.status,
          parsed,
        );
      }
      const errMsg =
        typeof errObj.message === "string" && errObj.message.trim()
          ? errObj.message
          : `MCP request failed with HTTP ${res.status}`;
      const errCode =
        ownCode ?? (typeof errObj.error === "string" && errObj.error.trim() ? errObj.error : "MCP_HTTP_ERROR");
      throw new ApiClayError(errCode, errMsg, res.status, parsed);
    }
    return parsed;
  }

  async initializeMcp(): Promise<Record<string, unknown>> {
    const rpc = await this.mcpRpc<Record<string, unknown>>("initialize", {
      protocolVersion: MCP_PROTOCOL_VERSION,
      capabilities: {},
      clientInfo: { name: "apiclay-raycast", version: "1.2.0" },
    });
    if (rpc.error) {
      throw new ApiClayError("MCP_RPC_ERROR", rpc.error.message, rpc.error.code);
    }
    return rpc.result ?? {};
  }

  async searchApis(
    params: {
      query?: string;
      category?: string;
      datasource_type?: string;
      limit?: number;
    } = {},
  ): Promise<McpSearchOutput> {
    const args: Record<string, unknown> = {};
    if (params.query?.trim()) args.query = params.query.trim();
    if (params.category?.trim()) args.category = params.category.trim();
    if (params.datasource_type?.trim()) args.datasource_type = params.datasource_type.trim();
    if (params.limit !== undefined) {
      args.limit = assertFiniteNumber(params.limit, "limit", true);
    }
    const rpc = await this.mcpRpc<McpToolResult>("tools/call", {
      name: "apiclay_search_apis",
      arguments: args,
    });
    return parseMcpToolResponse<McpSearchOutput>(rpc);
  }

  async describeApi(vendor: string): Promise<McpDescribeOutput> {
    const safeVendor = validateVendor(vendor);
    const rpc = await this.mcpRpc<McpToolResult>("tools/call", {
      name: "apiclay_describe_api",
      arguments: { vendor: safeVendor },
    });
    return parseMcpToolResponse<McpDescribeOutput>(rpc);
  }

  async callApiViaMcp(params: McpCallApiParams): Promise<Record<string, unknown>> {
    const safeVendor = validateVendor(params.vendor);
    const safePath = normalizeRoutePath(params.path);
    const method = validateMethod(params.method);
    const args: Record<string, unknown> = { vendor: safeVendor, path: safePath, method };
    const normalizedQuery = normalizeMcpQuery(params.query);
    if (normalizedQuery) args.query = normalizedQuery;
    const mergedHeaders: Record<string, string> = {};
    if (params.headers) {
      for (const [k, v] of Object.entries(params.headers)) {
        if (FORBIDDEN_CALLER_HEADERS.has(k.toLowerCase())) continue;
        mergedHeaders[k] = validateHeaderValue(k, v);
      }
    }
    if (params.asyncMode) {
      mergedHeaders["X-ApiClay-Async"] = "true";
    }
    if (Object.keys(mergedHeaders).length > 0) args.headers = mergedHeaders;
    if (params.body !== undefined) {
      assertNoBodyOnGetOrHead(method, params.body);
      args.body = validateMcpBodyObject(params.body);
    }
    const rpc = await this.mcpRpc<McpToolResult>("tools/call", {
      name: "apiclay_call_api",
      arguments: args,
    });
    return parseMcpToolResponse<Record<string, unknown>>(rpc);
  }

  async listClientApps(params: { app_id?: string; cursor?: string } = {}): Promise<ClientAppsListOutput> {
    const args: Record<string, unknown> = {};
    if (params.app_id?.trim()) {
      args.app_id = validateClientAppId(params.app_id);
    } else if (params.cursor?.trim()) {
      args.cursor = params.cursor.trim();
    }
    const rpc = await this.mcpRpc<McpToolResult>("tools/call", {
      name: "apiclay_client_apps_list",
      arguments: args,
    });
    return parseMcpToolResponse<ClientAppsListOutput>(rpc);
  }

  async listAllClientApps(maxPages = 20): Promise<{ apps: ClientAppOut[]; credits_left?: number }> {
    const apps: ClientAppOut[] = [];
    const seenCursors = new Set<string>();
    let cursor: string | undefined;
    let creditsLeft: number | undefined;
    for (let page = 0; page < maxPages; page++) {
      const res = await this.listClientApps(cursor ? { cursor } : {});
      if (res.credits_left !== undefined) creditsLeft = res.credits_left;
      if (Array.isArray(res.apps)) apps.push(...res.apps);
      const next = res.next_cursor?.trim();
      if (!next || seenCursors.has(next)) break;
      seenCursors.add(next);
      cursor = next;
    }
    return { apps, credits_left: creditsLeft };
  }

  async createClientApp(params: ClientAppCreateParams): Promise<ClientAppCreateOutput> {
    const name = params.name?.trim() ?? "";
    if (!name) {
      throw new ApiClayError("INVALID_NAME", "Client App name is required");
    }
    const platform = (params.platform ?? "web").trim();
    if (!platform) {
      throw new ApiClayError("INVALID_PLATFORM", "Client App platform is required");
    }
    const requestId = validateClientAppRequestId(params.request_id ?? generateClientAppRequestId());
    const routes = normalizeClientAppRoutes(params.routes);

    const args: Record<string, unknown> = { request_id: requestId, name, platform, routes };
    const webOrigins = params.web_origins ? normalizeWebOrigins(params.web_origins) : [];
    if (webOrigins.length > 0) {
      args.web_origins = webOrigins;
    }

    const rpc = await this.mcpRpc<McpToolResult>("tools/call", {
      name: "apiclay_client_app_create",
      arguments: args,
    });
    return parseMcpToolResponse<ClientAppCreateOutput>(rpc);
  }

  async addClientAppRoutes(params: ClientAppAddParams): Promise<ClientAppMutationOutput> {
    const appId = validateClientAppId(params.app_id);
    const hasRoutes = Array.isArray(params.routes) && params.routes.length > 0;
    const hasOrigins = Array.isArray(params.web_origins) && params.web_origins.length > 0;
    if (!hasRoutes && !hasOrigins) {
      throw new ApiClayError("INVALID_ARGUMENT", "Provide at least one route or web origin to add");
    }
    const args: Record<string, unknown> = { app_id: appId };
    if (hasRoutes && params.routes) args.routes = normalizeClientAppRoutes(params.routes);
    if (hasOrigins && params.web_origins) args.web_origins = normalizeWebOrigins(params.web_origins);
    const rpc = await this.mcpRpc<McpToolResult>("tools/call", {
      name: "apiclay_client_app_add",
      arguments: args,
    });
    return parseMcpToolResponse<ClientAppMutationOutput>(rpc);
  }

  async updateClientApp(params: ClientAppUpdateParams): Promise<ClientAppMutationOutput> {
    const appId = validateClientAppId(params.app_id);
    const args: Record<string, unknown> = { app_id: appId };
    if (params.remove_web_origins && params.remove_web_origins.length > 0) {
      args.remove_web_origins = normalizeWebOrigins(params.remove_web_origins);
    }
    if (params.remove_routes && params.remove_routes.length > 0) {
      args.remove_routes = normalizeClientAppRoutes(params.remove_routes);
    }
    if (params.paused !== undefined) args.paused = Boolean(params.paused);
    if (params.local_calls_per_hour !== undefined) {
      args.local_calls_per_hour = assertFiniteNumber(params.local_calls_per_hour, "local_calls_per_hour", true);
    }
    if (params.spend_alert_credits_per_day !== undefined) {
      args.spend_alert_credits_per_day = assertFiniteNumber(
        params.spend_alert_credits_per_day,
        "spend_alert_credits_per_day",
      );
    }
    if (Object.keys(args).length === 1) {
      throw new ApiClayError("INVALID_ARGUMENT", "Provide at least one field to update on the Client App");
    }
    const rpc = await this.mcpRpc<McpToolResult>("tools/call", {
      name: "apiclay_client_app_update",
      arguments: args,
    });
    return parseMcpToolResponse<ClientAppMutationOutput>(rpc);
  }

  async callAsClientApp(params: ClientAppCallParams): Promise<Record<string, unknown>> {
    const appId = validateClientAppId(params.app_id);
    const safeVendor = validateClientAppVendor(params.vendor);
    const safePath = normalizeRoutePath(params.path);
    const method = validateMethod(params.method);

    // Note: apiclay_client_app_call disallows custom headers (additionalProperties: false).
    const args: Record<string, unknown> = { app_id: appId, vendor: safeVendor, path: safePath, method };
    const normalizedQuery = normalizeMcpQuery(params.query);
    if (normalizedQuery) args.query = normalizedQuery;
    if (params.body !== undefined) {
      assertNoBodyOnGetOrHead(method, params.body);
      args.body = validateMcpBodyObject(params.body);
    }
    const rpc = await this.mcpRpc<McpToolResult>("tools/call", {
      name: "apiclay_client_app_call",
      arguments: args,
    });
    return parseMcpToolResponse<Record<string, unknown>>(rpc);
  }

  async callRoute<T = unknown>(options: CallRouteOptions): Promise<GatewayResponse<T>> {
    const method = validateMethod(options.method);
    assertNoBodyOnGetOrHead(method, options.body);
    const url = buildGatewayUrl(this.baseUrl, options.vendor, options.path, options.query, this.allowInsecureLocalhost);
    const headers: Record<string, string> = {
      Authorization: `Bearer ${this.apiKey}`,
      ...buildControlHeaders(options, "route"),
    };
    if (options.headers) {
      for (const [k, v] of Object.entries(options.headers)) {
        if (FORBIDDEN_CALLER_HEADERS.has(k.toLowerCase())) continue;
        setHeaderCaseInsensitive(headers, k, validateHeaderValue(k, v));
      }
    }
    let body: string | undefined;
    if (
      method !== "GET" &&
      method !== "HEAD" &&
      options.body !== undefined &&
      options.body !== null &&
      !(typeof options.body === "string" && options.body.trim() === "")
    ) {
      if (!Object.keys(headers).some((k) => k.toLowerCase() === "content-type")) {
        headers["Content-Type"] = "application/json";
      }
      body = typeof options.body === "string" ? options.body : JSON.stringify(options.body);
    }
    const requestPath = new URL(url).pathname;
    return this.fetchWithTimeout(url, { method, headers, body }, (res) =>
      this.toGatewayResponse<T>(res, requestPath, method),
    );
  }

  async extractUrl<T = unknown>(options: ExtractUrlOptions): Promise<GatewayResponse<T>> {
    const url = buildExtractUrl(this.baseUrl, options.url, this.allowInsecureLocalhost);
    const headers: Record<string, string> = {
      Authorization: `Bearer ${this.apiKey}`,
      ...buildControlHeaders({
        htmlFormat: options.htmlFormat,
        htmlSelector: options.htmlSelector,
        renderMode: options.renderMode,
        browserEngine: options.browserEngine,
        waitUntil: options.waitUntil,
        evalJs: options.evalJs,
        interceptUrl: options.interceptUrl,
        extractSpec: options.extractSpec,
        proxyConfig: options.proxyConfig,
        requestId: options.requestId,
      }),
    };
    return this.fetchWithTimeout(url, { method: "GET", headers }, (res) =>
      this.toGatewayResponse<T>(res, EXTRACT_ROUTE_PATH, "GET"),
    );
  }

  async extractBatch(options: BatchExtractOptions): Promise<{
    status: number;
    headers: Record<string, string>;
    lines: BatchExtractLine[];
  }> {
    if (!Array.isArray(options.urls) || options.urls.length === 0) {
      throw new ApiClayError("INVALID_URLS", "At least one URL is required for batch extraction");
    }
    const safeUrls = options.urls.map((u) => validateHttpUrl(u));
    const proxyObj = normalizeProxyConfig(options.proxy).object;
    const headers: Record<string, string> = {
      Authorization: `Bearer ${this.apiKey}`,
      "Content-Type": "application/json",
    };
    if (options.requestId?.trim()) {
      headers["X-Request-ID"] = validateRequestId(options.requestId);
    }

    const payload: Record<string, unknown> = { urls: safeUrls, proxy: proxyObj };
    if (options.outputMode?.trim()) payload.output_mode = options.outputMode.trim();
    if (options.renderMode?.trim()) payload.render_mode = options.renderMode.trim();
    if (options.browserEngine?.trim()) {
      const engine = options.browserEngine.trim().toLowerCase();
      if (engine !== "auto") {
        throw new ApiClayError("INVALID_BROWSER_ENGINE", 'browserEngine must be "auto"');
      }
      payload.browser_engine = engine;
    }
    if (options.waitUntil?.trim()) payload.wait_until = validateWaitUntil(options.waitUntil);
    if (options.htmlSelector?.trim()) {
      payload.html_selector = validateHeaderValue("X-ApiClay-Html-Selector", options.htmlSelector.trim());
    }
    if (options.evalJs?.trim()) payload.eval_js = options.evalJs;
    if (options.interceptUrl?.trim()) payload.intercept_url = options.interceptUrl;
    if (options.extractSpec !== undefined && options.extractSpec !== "") {
      const specObj =
        typeof options.extractSpec === "string"
          ? parseJsonObjectInput(options.extractSpec, "extractSpec")
          : options.extractSpec;
      if (specObj && typeof specObj === "object" && !Array.isArray(specObj)) {
        payload.extract = specObj;
      } else if (specObj !== undefined) {
        throw new ApiClayError("INVALID_EXTRACT_SPEC", "extractSpec must be a JSON object");
      }
    }

    const { res, rawText } = await this.fetchWithTimeout(
      `${this.baseUrl}${EXTRACT_ROUTE_PATH}`,
      {
        method: "POST",
        headers,
        body: JSON.stringify(payload),
      },
      async (response) => ({ res: response, rawText: await response.text() }),
    );
    if (!res.ok) {
      let parsed: unknown = rawText;
      if (rawText.trim().length > 0) {
        try {
          parsed = JSON.parse(rawText);
        } catch {
          parsed = rawText;
        }
      }
      this.throwGatewayHttpError(res.status, rawText, parsed, EXTRACT_ROUTE_PATH);
    }
    return {
      status: res.status,
      headers: headersToRecord(res.headers),
      lines: parseNdjsonLines<BatchExtractLine>(rawText),
    };
  }

  // -- Hosted MCP Tools (Monitors, Websets, Extract, Import, API Create) ----

  async listMonitorsViaMcp(params: { monitor_id?: string } = {}): Promise<McpBridgeResult> {
    const args: Record<string, unknown> = {};
    if (params.monitor_id?.trim()) args.monitor_id = validateBridgeId(params.monitor_id, "monitor_id");
    const rpc = await this.mcpRpc<McpToolResult>("tools/call", { name: "apiclay_monitor_list", arguments: args });
    return parseMcpToolResponse<McpBridgeResult>(rpc);
  }

  async createMonitorViaMcp(params: MonitorCreateParams): Promise<McpBridgeResult> {
    const args = this.validateMonitorPayload(params, true);
    const rpc = await this.mcpRpc<McpToolResult>("tools/call", { name: "apiclay_monitor_create", arguments: args });
    return parseMcpToolResponse<McpBridgeResult>(rpc);
  }

  async updateMonitorViaMcp(params: MonitorUpdateParams): Promise<McpBridgeResult> {
    const safeId = validateBridgeId(params.monitor_id, "monitor_id");
    const args = this.validateMonitorPayload(params, false);
    args.monitor_id = safeId;
    if (params.trigger_route !== undefined) args.trigger_route = params.trigger_route;
    if (params.alert_on_failure !== undefined) args.alert_on_failure = Boolean(params.alert_on_failure);
    if (params.save_run_history !== undefined) args.save_run_history = Boolean(params.save_run_history);
    const rpc = await this.mcpRpc<McpToolResult>("tools/call", { name: "apiclay_monitor_update", arguments: args });
    return parseMcpToolResponse<McpBridgeResult>(rpc);
  }

  async deleteMonitorViaMcp(monitorId: string): Promise<McpBridgeResult> {
    const safeId = validateBridgeId(monitorId, "monitor_id");
    const rpc = await this.mcpRpc<McpToolResult>("tools/call", {
      name: "apiclay_monitor_delete",
      arguments: { monitor_id: safeId },
    });
    return parseMcpToolResponse<McpBridgeResult>(rpc);
  }

  async createWebsetViaMcp(params: WebsetCreateParams): Promise<McpBridgeResult> {
    const args = this.validateWebsetPayload(params);
    const rpc = await this.mcpRpc<McpToolResult>("tools/call", { name: "apiclay_webset_create", arguments: args });
    return parseMcpToolResponse<McpBridgeResult>(rpc);
  }

  async getWebsetStatusViaMcp(params: { webset_id?: string } = {}): Promise<McpBridgeResult> {
    const args: Record<string, unknown> = {};
    if (params.webset_id?.trim()) args.webset_id = validateBridgeId(params.webset_id, "webset_id");
    const rpc = await this.mcpRpc<McpToolResult>("tools/call", { name: "apiclay_webset_status", arguments: args });
    return parseMcpToolResponse<McpBridgeResult>(rpc);
  }

  async getWebsetResultsViaMcp(params: WebsetResultsParams): Promise<McpBridgeResult> {
    const safeId = validateBridgeId(params.webset_id, "webset_id");
    const args: Record<string, unknown> = { webset_id: safeId };
    if (params.export?.trim()) {
      args.export = params.export.trim();
    } else {
      if (params.offset !== undefined) args.offset = assertFiniteNumber(params.offset, "offset", true);
      if (params.limit !== undefined) args.limit = assertFiniteNumber(params.limit, "limit", true);
    }
    const rpc = await this.mcpRpc<McpToolResult>("tools/call", { name: "apiclay_webset_results", arguments: args });
    return parseMcpToolResponse<McpBridgeResult>(rpc);
  }

  async extractUrlViaMcp(params: McpExtractUrlParams): Promise<Record<string, unknown>> {
    const hasUrl = typeof params.url === "string" && params.url.trim().length > 0;
    const hasUrls = Array.isArray(params.urls) && params.urls.length > 0;
    if (!hasUrl && !hasUrls) throw new ApiClayError("INVALID_URLS", "Provide url or urls for apiclay_extract_url");

    const args: Record<string, unknown> = {};
    if (hasUrl && params.url) args.url = validateHttpUrl(params.url);
    if (hasUrls && params.urls) args.urls = params.urls.map((u) => validateHttpUrl(u));
    if (params.format?.trim()) args.format = params.format.trim();
    if (params.render?.trim()) args.render = params.render.trim();
    if (params.selector?.trim()) args.selector = validateHeaderValue("X-ApiClay-Html-Selector", params.selector.trim());
    if (params.proxy_type?.trim()) args.proxy_type = params.proxy_type.trim();
    if (params.country?.trim()) args.country = params.country.trim();
    if (params.cap_bytes !== undefined) args.cap_bytes = assertFiniteNumber(params.cap_bytes, "cap_bytes", true);
    if (params.hostname?.trim()) args.hostname = params.hostname.trim();
    if (params.username?.trim()) args.username = params.username.trim();
    if (params.password) args.password = params.password;
    const rpc = await this.mcpRpc<McpToolResult>("tools/call", { name: "apiclay_extract_url", arguments: args });
    return parseMcpToolResponse<Record<string, unknown>>(rpc);
  }

  async importSpecViaMcp(params: ImportSpecParams): Promise<McpBridgeResult> {
    if (!params.content?.trim()) throw new ApiClayError("INVALID_CONTENT", "Spec content is required");
    const kind = validateImportKind(params.kind);
    const args: Record<string, unknown> = { content: params.content };
    if (kind) args.kind = kind;
    const rpc = await this.mcpRpc<McpToolResult>("tools/call", { name: "apiclay_import_spec", arguments: args });
    return parseMcpToolResponse<McpBridgeResult>(rpc);
  }

  async createApiViaMcp(params: ApiListingCreateParams): Promise<McpBridgeResult> {
    const args = this.validateApiCreatePayload(params);
    const rpc = await this.mcpRpc<McpToolResult>("tools/call", { name: "apiclay_api_create", arguments: args });
    return parseMcpToolResponse<McpBridgeResult>(rpc);
  }

  // -- ApiClay /v1/ REST API Endpoints (Bearer API Key) ---------------------

  private async restBridgeRequest<T = unknown>(
    method: HttpMethod,
    bridgePath: string,
    options: {
      query?: Record<string, string | number | boolean | undefined | null>;
      body?: unknown;
      contentType?: string;
      requestId?: string;
    } = {},
  ): Promise<GatewayResponse<T>> {
    const url = new URL(`${this.baseUrl}${bridgePath}`);
    if (options.query) {
      for (const [k, v] of Object.entries(options.query)) {
        if (v !== undefined && v !== null && String(v) !== "") url.searchParams.set(k, String(v));
      }
    }
    const headers: Record<string, string> = {
      Authorization: `Bearer ${this.apiKey}`,
      Accept: "application/json",
    };
    if (options.requestId?.trim()) headers["X-Request-ID"] = validateRequestId(options.requestId);
    let body: string | undefined;
    if (options.body !== undefined && (method === "POST" || method === "PUT")) {
      headers["Content-Type"] = options.contentType ?? "application/json";
      body = typeof options.body === "string" ? options.body : JSON.stringify(options.body);
    }
    return this.fetchWithTimeout(url.toString(), { method, headers, body }, (res) =>
      this.toGatewayResponse<T>(res, bridgePath, method),
    );
  }

  async getAsyncRun<T = Record<string, unknown>>(runId: string): Promise<GatewayResponse<T>> {
    const safeRunId = validateBridgeId(runId, "run_id");
    return this.restBridgeRequest<T>("GET", `/v1/api/apiclay/runs/${safeRunId}`);
  }

  async cancelAsyncRun<T = Record<string, unknown>>(
    runId: string,
    options: { onlyApproving?: boolean } = {},
  ): Promise<GatewayResponse<T>> {
    const safeRunId = validateBridgeId(runId, "run_id");
    return this.restBridgeRequest<T>("DELETE", `/v1/api/apiclay/runs/${safeRunId}`, {
      query: options.onlyApproving ? { only_approving: "true" } : undefined,
    });
  }

  async approveAsyncRun<T = Record<string, unknown>>(
    runId: string,
    inputs?: Record<string, unknown>,
  ): Promise<GatewayResponse<T>> {
    const safeRunId = validateBridgeId(runId, "run_id");
    const body = inputs !== undefined ? validateMcpBodyObject(inputs) : undefined;
    return this.restBridgeRequest<T>("POST", `/v1/api/apiclay/runs/${safeRunId}/approve`, { body });
  }

  async getAccountStatus<T = Record<string, unknown>>(params: AccountStatusParams = {}): Promise<GatewayResponse<T>> {
    const query: Record<string, string | number | undefined> = {};
    if (params.tz?.trim()) query.tz = params.tz.trim();
    if (params.include_analytics !== undefined) query.include_analytics = params.include_analytics ? "true" : "false";
    if (params.days !== undefined) query.days = assertFiniteNumber(params.days, "days", true);
    if (params.start_date?.trim()) {
      const normalized = normalizeStartDate(params.start_date);
      if (normalized) query.start_date = normalized;
    }
    return this.restBridgeRequest<T>("GET", "/v1/account/status", { query });
  }

  async getPricingCatalog<T = Record<string, unknown>>(params: PricingCatalogParams = {}): Promise<GatewayResponse<T>> {
    const res = await this.restBridgeRequest<T>("GET", "/v1/pricing/catalog");
    const country = params.country?.trim().toUpperCase();
    if (country && res.data && typeof res.data === "object" && !Array.isArray(res.data)) {
      const record = res.data as Record<string, unknown>;
      if (Array.isArray(record.options)) {
        const filtered = record.options.filter((opt) => {
          if (!opt || typeof opt !== "object") return true;
          const item = opt as Record<string, unknown>;
          const itemCountry = typeof item.country === "string" ? item.country.trim().toUpperCase() : undefined;
          const countries = Array.isArray(item.countries)
            ? item.countries.map((c) => String(c).trim().toUpperCase())
            : undefined;
          if (itemCountry) return itemCountry === country;
          if (countries && countries.length > 0) return countries.includes(country);
          return true;
        });
        return { ...res, data: { ...record, options: filtered, filtered_country: country } as T };
      }
    }
    return res;
  }

  async searchCatalogRest(params: CatalogRestSearchParams = {}): Promise<GatewayResponse<McpSearchOutput>> {
    const query: Record<string, string | number | undefined> = {};
    if (params.q?.trim()) query.q = params.q.trim();
    if (params.category?.trim()) query.category = params.category.trim();
    if (params.datasource_type?.trim()) query.datasource_type = params.datasource_type.trim();
    if (params.limit !== undefined) {
      query.limit = assertFiniteNumber(params.limit, "limit", true);
    }
    return this.restBridgeRequest<McpSearchOutput>("GET", "/v1/catalog/search", { query });
  }

  async describeCatalogRest(vendor: string): Promise<GatewayResponse<McpDescribeOutput>> {
    const safeVendor = validateVendor(vendor);
    return this.restBridgeRequest<McpDescribeOutput>("GET", `/v1/catalog/${encodeURIComponent(safeVendor)}`);
  }

  async restListMonitors<T = Record<string, unknown>>(): Promise<GatewayResponse<T>> {
    return this.restBridgeRequest<T>("GET", "/v1/monitors");
  }

  async restCreateMonitor<T = Record<string, unknown>>(params: MonitorCreateParams): Promise<GatewayResponse<T>> {
    return this.restBridgeRequest<T>("POST", "/v1/monitors", { body: this.validateMonitorPayload(params, true) });
  }

  async restGetMonitor<T = Record<string, unknown>>(monitorId: string): Promise<GatewayResponse<T>> {
    return this.restBridgeRequest<T>("GET", `/v1/monitors/${validateBridgeId(monitorId, "monitor_id")}`);
  }

  async restUpdateMonitor<T = Record<string, unknown>>(params: MonitorUpdateParams): Promise<GatewayResponse<T>> {
    const safeId = validateBridgeId(params.monitor_id, "monitor_id");
    const body = this.validateMonitorPayload(params, false);
    if (params.trigger_route !== undefined) body.trigger_route = params.trigger_route;
    if (params.alert_on_failure !== undefined) body.alert_on_failure = Boolean(params.alert_on_failure);
    if (params.save_run_history !== undefined) body.save_run_history = Boolean(params.save_run_history);
    return this.restBridgeRequest<T>("PUT", `/v1/monitors/${safeId}`, { body });
  }

  async restSetMonitorActive<T = Record<string, unknown>>(
    monitorId: string,
    active: boolean,
  ): Promise<GatewayResponse<T>> {
    const safeId = validateBridgeId(monitorId, "monitor_id");
    const existingRes = await this.restGetMonitor<Record<string, unknown>>(safeId);
    const raw = existingRes.data;
    const source =
      raw && typeof raw === "object" && raw.monitor && typeof raw.monitor === "object"
        ? (raw.monitor as Record<string, unknown>)
        : raw;
    if (!source || typeof source !== "object") {
      throw new ApiClayError("INVALID_MONITOR", "Could not read existing monitor configuration");
    }
    const payload: Record<string, unknown> = {};
    for (const [k, v] of Object.entries(source)) {
      if (MONITOR_READ_ONLY_KEYS.has(k) || v === undefined) continue;
      if (k === "webhook" && v && typeof v === "object" && !Array.isArray(v)) {
        const hook = { ...(v as Record<string, unknown>) };
        delete hook.secret_set;
        if (!hook.secret) delete hook.secret;
        payload.webhook = hook;
      } else {
        payload[k] = v;
      }
    }
    payload.active = Boolean(active);
    return this.restBridgeRequest<T>("PUT", `/v1/monitors/${safeId}`, { body: payload });
  }

  async restGetMonitorIfFound<T = Record<string, unknown>>(monitorId: string): Promise<GatewayResponse<T> | null> {
    try {
      return await this.restGetMonitor<T>(monitorId);
    } catch (err) {
      if (isNotFoundError(err)) return null;
      throw err;
    }
  }

  async restDeleteMonitor<T = Record<string, unknown>>(monitorId: string): Promise<GatewayResponse<T>> {
    return this.restBridgeRequest<T>("DELETE", `/v1/monitors/${validateBridgeId(monitorId, "monitor_id")}`);
  }

  async restRunMonitor<T = Record<string, unknown>>(monitorId: string): Promise<GatewayResponse<T>> {
    return this.restBridgeRequest<T>("POST", `/v1/monitors/${validateBridgeId(monitorId, "monitor_id")}/run`);
  }

  async restListMonitorDeliveries<T = Record<string, unknown>>(monitorId: string): Promise<GatewayResponse<T>> {
    return this.restBridgeRequest<T>("GET", `/v1/monitors/${validateBridgeId(monitorId, "monitor_id")}/deliveries`);
  }

  async restListWebsets<T = Record<string, unknown>>(): Promise<GatewayResponse<T>> {
    return this.restBridgeRequest<T>("GET", "/v1/websets");
  }

  async restCreateWebset<T = Record<string, unknown>>(
    params: WebsetCreateParams | { csv: string },
  ): Promise<GatewayResponse<T>> {
    if ("csv" in params) {
      if (!params.csv.trim()) throw new ApiClayError("INVALID_CSV", "CSV content is required");
      return this.restBridgeRequest<T>("POST", "/v1/websets", {
        body: params.csv,
        contentType: "text/csv; charset=utf-8",
      });
    }
    return this.restBridgeRequest<T>("POST", "/v1/websets", { body: this.validateWebsetPayload(params) });
  }

  async restGetWebset<T = Record<string, unknown>>(websetId: string): Promise<GatewayResponse<T>> {
    return this.restBridgeRequest<T>("GET", `/v1/websets/${validateBridgeId(websetId, "webset_id")}`);
  }

  async restGetWebsetRows<T = Record<string, unknown>>(
    websetId: string,
    params: WebsetRowsParams = {},
  ): Promise<GatewayResponse<T>> {
    const safeId = validateBridgeId(websetId, "webset_id");
    const query: Record<string, string | number | undefined> = {};
    if (params.offset !== undefined) query.offset = assertFiniteNumber(params.offset, "offset", true);
    if (params.limit !== undefined) query.limit = assertFiniteNumber(params.limit, "limit", true);
    return this.restBridgeRequest<T>("GET", `/v1/websets/${safeId}/rows`, { query });
  }

  async restExportWebset<T = WebsetExportDescriptor>(
    websetId: string,
    format: WebsetExportFormat | string,
  ): Promise<GatewayResponse<T>> {
    const safeId = validateBridgeId(websetId, "webset_id");
    const safeFormat = validateSafeUrlSegment(format, "INVALID_EXPORT", "export format");
    const res = await this.restBridgeRequest<T>(
      "GET",
      `/v1/websets/${safeId}/export.${encodeURIComponent(safeFormat)}`,
    );
    const retryHeader = res.headers["retry-after"];
    if (retryHeader && res.data && typeof res.data === "object" && !Array.isArray(res.data)) {
      const parsedRetry = Number.parseInt(retryHeader, 10);
      const record = res.data as Record<string, unknown>;
      if (Number.isFinite(parsedRetry) && parsedRetry > 0 && record.retry_after === undefined) {
        return { ...res, data: { ...record, retry_after: parsedRetry } as T };
      }
    }
    return res;
  }

  async restPauseWebset<T = Record<string, unknown>>(websetId: string): Promise<GatewayResponse<T>> {
    return this.restBridgeRequest<T>("POST", `/v1/websets/${validateBridgeId(websetId, "webset_id")}/pause`);
  }

  async restResumeWebset<T = Record<string, unknown>>(
    websetId: string,
    params?: WebsetResumeParams,
  ): Promise<GatewayResponse<T>> {
    const safeId = validateBridgeId(websetId, "webset_id");
    let body: Record<string, unknown> | undefined;
    if (params && params.max_cost_credits !== undefined) {
      if (params.max_cost_credits !== null) {
        assertFiniteNumber(params.max_cost_credits, "max_cost_credits");
      }
      body = { max_cost_credits: params.max_cost_credits };
    }
    return this.restBridgeRequest<T>("POST", `/v1/websets/${safeId}/resume`, { body });
  }

  async restCancelWebset<T = Record<string, unknown>>(websetId: string): Promise<GatewayResponse<T>> {
    return this.restBridgeRequest<T>("POST", `/v1/websets/${validateBridgeId(websetId, "webset_id")}/cancel`);
  }

  async restDeleteWebset<T = Record<string, unknown>>(websetId: string): Promise<GatewayResponse<T>> {
    return this.restBridgeRequest<T>("DELETE", `/v1/websets/${validateBridgeId(websetId, "webset_id")}`);
  }

  async restImportSpec<T = Record<string, unknown>>(params: ImportSpecParams): Promise<GatewayResponse<T>> {
    if (!params.content?.trim()) throw new ApiClayError("INVALID_CONTENT", "Spec content is required");
    const kind = validateImportKind(params.kind);
    const body: Record<string, unknown> = { content: params.content };
    if (kind) body.kind = kind;
    return this.restBridgeRequest<T>("POST", "/v1/import", { body });
  }

  async restCreateApi<T = Record<string, unknown>>(params: ApiListingCreateParams): Promise<GatewayResponse<T>> {
    const res = await this.restBridgeRequest<T>("POST", "/v1/apis", { body: this.validateApiCreatePayload(params) });
    if (res.data && typeof res.data === "object" && !Array.isArray(res.data)) {
      return {
        ...res,
        data: {
          status: params.status,
          is_active: params.is_active,
          ...(res.data as Record<string, unknown>),
        } as T,
      };
    }
    return res;
  }

  async restListAutomations<T = Record<string, unknown>>(): Promise<GatewayResponse<T>> {
    return this.restBridgeRequest<T>("GET", "/v1/automations");
  }

  async restCreateAutomation<T = Record<string, unknown>>(
    payload: Record<string, unknown>,
  ): Promise<GatewayResponse<T>> {
    return this.restBridgeRequest<T>("POST", "/v1/automations", { body: validateMcpBodyObject(payload) });
  }

  async restListAutomationRuns<T = Record<string, unknown>>(
    params: AutomationRunsParams = {},
  ): Promise<GatewayResponse<T>> {
    const query: Record<string, string | number | undefined> = {};
    if (params.automation_id?.trim()) query.automation_id = validateBridgeId(params.automation_id, "automation_id");
    if (params.limit !== undefined) query.limit = assertFiniteNumber(params.limit, "limit", true);
    return this.restBridgeRequest<T>("GET", "/v1/automations/runs", { query });
  }

  private validateMonitorPayload(
    params: MonitorCreateParams | MonitorUpdateParams,
    _requireWebhook: boolean,
  ): Record<string, unknown> {
    const name = params.name?.trim() ?? "";
    if (!name) throw new ApiClayError("INVALID_NAME", "Monitor name is required");
    if (!params.target || typeof params.target !== "object")
      throw new ApiClayError("INVALID_TARGET", "Monitor target is required");
    const vendor = validateVendor(params.target.vendor);
    const routePath = normalizeRoutePath(params.target.path);
    const method = validateMethod(params.target.method);
    if (!params.schedule || typeof params.schedule !== "object")
      throw new ApiClayError("INVALID_SCHEDULE", "Monitor schedule is required");
    if (params.schedule.interval_seconds !== undefined) {
      assertFiniteNumber(params.schedule.interval_seconds, "schedule.interval_seconds", true);
    }
    if (params.schedule.run_at !== undefined) {
      assertFiniteNumber(params.schedule.run_at, "schedule.run_at");
    }

    const out: Record<string, unknown> = {
      name,
      target: { ...params.target, vendor, path: `/${routePath}`, method },
      schedule: params.schedule,
    };
    if (params.diff !== undefined) out.diff = params.diff;
    if (params.webhook !== undefined) {
      const hookUrl = validateHttpUrl(params.webhook.url);
      out.webhook = { ...params.webhook, url: hookUrl };
    }
    if (params.active !== undefined) out.active = Boolean(params.active);
    return out;
  }

  private validateWebsetPayload(params: WebsetCreateParams): Record<string, unknown> {
    const name = params.name?.trim() ?? "";
    if (!name) throw new ApiClayError("INVALID_NAME", "Webset name is required");
    if (!Array.isArray(params.rows) || params.rows.length === 0) {
      throw new ApiClayError("INVALID_ROWS", "Webset requires at least one row");
    }
    const kind = (params.kind ?? "route").trim();
    const out: Record<string, unknown> = { name, kind, rows: params.rows };
    if (params.target !== undefined) out.target = params.target;
    if (params.mapping !== undefined) out.mapping = params.mapping;
    if (params.extract !== undefined) out.extract = params.extract;
    if (params.concurrency !== undefined) {
      out.concurrency = assertFiniteNumber(params.concurrency, "concurrency", true);
    }
    if (params.max_cost_credits !== undefined) {
      out.max_cost_credits = assertFiniteNumber(params.max_cost_credits, "max_cost_credits");
    }
    return out;
  }

  private validateApiCreatePayload(params: ApiListingCreateParams): Record<string, unknown> {
    const name = params.name?.trim() ?? "";
    if (!name) throw new ApiClayError("INVALID_NAME", "API name is required");
    const price = assertFiniteNumber(params.pay_as_you_go_price, "pay_as_you_go_price");
    if (typeof params.is_active !== "boolean") {
      throw new ApiClayError("INVALID_IS_ACTIVE", "is_active must be a boolean");
    }
    const status = typeof params.status === "string" ? params.status.trim() : "";
    if (!status) throw new ApiClayError("INVALID_STATUS", "status is required");
    const out: Record<string, unknown> = {
      name,
      short_title: params.short_title?.trim() ?? "",
      version: params.version?.trim() ?? "",
      about: params.about?.trim() ?? "",
      category: params.category?.trim() ?? "",
      tags: Array.isArray(params.tags) ? params.tags : [],
      pay_as_you_go_price: price,
      status,
      is_active: params.is_active,
    };
    if (params.datasource_type !== undefined) out.datasource_type = params.datasource_type;
    if (params.datasource_value !== undefined) out.datasource_value = params.datasource_value;
    if (params.custom_http_routes !== undefined) out.custom_http_routes = params.custom_http_routes;
    if (params.datasource_tables !== undefined) out.datasource_tables = params.datasource_tables;
    if (params.datasource_airtable_token !== undefined)
      out.datasource_airtable_token = params.datasource_airtable_token;
    if (params.trial_enabled !== undefined) out.trial_enabled = Boolean(params.trial_enabled);
    if (params.trial_requests !== undefined) {
      out.trial_requests = assertFiniteNumber(params.trial_requests, "trial_requests", true);
    }
    if (params.rate_limits !== undefined) out.rate_limits = params.rate_limits;
    if (params.plans !== undefined) out.plans = params.plans;
    if (params.active_plan_index !== undefined) {
      out.active_plan_index = assertFiniteNumber(params.active_plan_index, "active_plan_index", true);
    }
    return out;
  }

  private async readBoundedBinary(res: Response, maxBytes = MAX_INLINE_BINARY_BYTES): Promise<Uint8Array> {
    const contentLengthHeader = res.headers.get("content-length");
    if (contentLengthHeader) {
      const declared = Number.parseInt(contentLengthHeader, 10);
      if (Number.isFinite(declared) && declared > maxBytes) {
        try {
          await res.body?.cancel();
        } catch {
          // Ignore stream cancel errors
        }
        throw new ApiClayError(
          "BINARY_TOO_LARGE",
          `Binary response (${declared.toLocaleString()} bytes) exceeds the ${maxBytes.toLocaleString()}-byte inline limit.`,
          res.status,
        );
      }
    }

    if (res.body && typeof res.body.getReader === "function") {
      const reader = res.body.getReader();
      const chunks: Uint8Array[] = [];
      let total = 0;
      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          if (!value) continue;
          total += value.byteLength;
          if (total > maxBytes) {
            try {
              await reader.cancel();
            } catch {
              // Ignore stream cancel errors so BINARY_TOO_LARGE is preserved
            }
            throw new ApiClayError(
              "BINARY_TOO_LARGE",
              `Binary response exceeds the ${maxBytes.toLocaleString()}-byte inline limit.`,
              res.status,
            );
          }
          chunks.push(value);
        }
      } finally {
        try {
          reader.releaseLock();
        } catch {
          // Ignore lock release errors
        }
      }
      const out = new Uint8Array(total);
      let offset = 0;
      for (const chunk of chunks) {
        out.set(chunk, offset);
        offset += chunk.byteLength;
      }
      return out;
    }

    const buffer = new Uint8Array(await res.arrayBuffer());
    if (buffer.byteLength > maxBytes) {
      throw new ApiClayError(
        "BINARY_TOO_LARGE",
        `Binary response (${buffer.byteLength.toLocaleString()} bytes) exceeds the ${maxBytes.toLocaleString()}-byte inline limit.`,
        res.status,
      );
    }
    return buffer;
  }

  private async toGatewayResponse<T>(res: Response, requestPath = "", method = "GET"): Promise<GatewayResponse<T>> {
    const responseHeaders = headersToRecord(res.headers);
    const contentType = res.headers.get("content-type") ?? "";
    const billing = extractResponseBillingHeaders(responseHeaders);
    const textResponse = isTextContentType(contentType);

    if (res.ok && method !== "HEAD" && res.status !== 204 && res.status !== 205 && !textResponse) {
      const buffer = await this.readBoundedBinary(res);
      return {
        status: res.status,
        ok: res.ok,
        contentType,
        headers: responseHeaders,
        billing,
        data: {
          binary: true,
          content_type: contentType,
          byte_length: buffer.byteLength,
        } as T,
        rawText: "",
        isBinary: true,
        byteLength: buffer.byteLength,
        binaryData: buffer,
      };
    }

    const rawText = method === "HEAD" ? "" : await res.text();
    let data: unknown = rawText;
    if (contentType.toLowerCase().includes("json") && rawText.trim().length > 0) {
      try {
        data = JSON.parse(rawText);
      } catch {
        data = rawText;
      }
    }
    if (!res.ok) {
      this.throwGatewayHttpError(res.status, rawText, data, requestPath);
    }
    return {
      status: res.status,
      ok: res.ok,
      contentType,
      headers: responseHeaders,
      billing,
      data: data as T,
      rawText,
      isBinary: false,
    };
  }

  private throwGatewayHttpError(status: number, rawText: string, data: unknown, requestPath: string): never {
    const errObj =
      data && typeof data === "object" && !Array.isArray(data)
        ? (data as { code?: string; error?: string; message?: string })
        : undefined;
    const ownCode =
      errObj && typeof errObj.code === "string" && errObj.code && errObj.code === errObj.error
        ? errObj.code
        : undefined;
    const isCalledApi = requestPath.startsWith("/v1/api/") && !requestPath.startsWith("/v1/api/apiclay/runs/");
    const isApiClayRefusal = Boolean(ownCode && ownCode !== "SOURCE_UNAVAILABLE");
    const rawMessage = errObj?.message ?? (rawText || `Request failed with HTTP ${status}`);

    if (ownCode === "AUTH_FAILED" || (!isCalledApi && status === 401)) {
      throw new ApiClayError(
        "AUTH_FAILED",
        `ApiClay rejected your API key (HTTP ${status}): ${rawMessage}`,
        status,
        data,
      );
    }
    if (status === 402 && (ownCode === "INSUFFICIENT_BALANCE" || !isCalledApi)) {
      throw new ApiClayError(
        "INSUFFICIENT_BALANCE",
        `Your ApiClay account does not have enough credits (HTTP 402): ${rawMessage}`,
        status,
        data,
      );
    }
    if (status === 429 && (!isCalledApi || ownCode === "RATE_LIMIT_REACHED" || ownCode === "POLICY_LIMIT_EXCEEDED")) {
      const rateCode = ownCode ?? "RATE_LIMIT_REACHED";
      throw new ApiClayError(
        rateCode,
        `ApiClay rate or policy limit reached (HTTP 429, ${rateCode}): ${rawMessage}`,
        status,
        data,
      );
    }
    if (status === 403 && isApiClayRefusal) {
      throw new ApiClayError(ownCode!, `ApiClay refused request (HTTP 403, ${ownCode}): ${rawMessage}`, status, data);
    }
    if (isCalledApi && !isApiClayRefusal && (status === 401 || status === 402 || status === 403 || status === 429)) {
      throw new ApiClayError(
        `UPSTREAM_HTTP_${status}`,
        `The API or webpage you called answered with HTTP ${status} (not from your ApiClay account): ${rawMessage}`,
        status,
        data,
        { isUpstreamError: true },
      );
    }

    const isResourceNotFound = status === 404 && !errObj?.code;
    throw new ApiClayError(ownCode ?? errObj?.code ?? errObj?.error ?? `HTTP_${status}`, rawMessage, status, data, {
      isNotFound: isResourceNotFound,
    });
  }
}

export function shellQuote(value: string): string {
  return `'${value.replace(/'/g, "'\\''")}'`;
}

export interface SnippetOptions extends ControlHeaderOptions {
  baseUrl?: string;
  vendor: string;
  path: string;
  method?: HttpMethod | string;
  query?: Record<string, string | number | boolean>;
  headers?: Record<string, string>;
  body?: unknown;
  appId?: string;
}

function mergeSnippetHeaders(options: SnippetOptions): Record<string, string> {
  const merged: Record<string, string> = { ...buildControlHeaders(options, "route") };
  if (options.headers) {
    for (const [k, v] of Object.entries(options.headers)) {
      if (FORBIDDEN_CALLER_HEADERS.has(k.toLowerCase())) continue;
      setHeaderCaseInsensitive(merged, k, validateHeaderValue(k, v));
    }
  }
  return merged;
}

export function generateCurlSnippet(options: SnippetOptions): string {
  const method = validateMethod(options.method);
  const fullUrl = buildGatewayUrl(options.baseUrl ?? DEFAULT_BASE_URL, options.vendor, options.path, options.query);
  const mergedHeaders = mergeSnippetHeaders(options);

  const lines: string[] = [
    `curl -X ${method} ${shellQuote(fullUrl)} \\`,
    '  -H "Authorization: Bearer ${APICLAY_API_KEY}"',
  ];
  for (const [k, v] of Object.entries(mergedHeaders)) {
    lines[lines.length - 1] += " \\";
    lines.push(`  -H ${shellQuote(`${k}: ${v}`)}`);
  }
  const hasContentType = Object.keys(mergedHeaders).some((k) => k.toLowerCase() === "content-type");
  if (
    method !== "GET" &&
    method !== "HEAD" &&
    options.body !== undefined &&
    options.body !== null &&
    !(typeof options.body === "string" && options.body.trim() === "")
  ) {
    lines[lines.length - 1] += " \\";
    if (!hasContentType) {
      lines.push("  -H 'Content-Type: application/json' \\");
    }
    const bodyText = typeof options.body === "string" ? options.body : JSON.stringify(options.body);
    lines.push(`  -d ${shellQuote(bodyText)}`);
  }
  return lines.join("\n");
}

export function generateExtractCurlSnippet(options: {
  baseUrl?: string;
  url: string;
  htmlFormat?: string;
  htmlSelector?: string;
  renderMode?: string;
  proxyConfig?: string;
  requestId?: string;
}): string {
  const fullUrl = buildExtractUrl(options.baseUrl ?? DEFAULT_BASE_URL, options.url);
  const headers = buildControlHeaders({
    htmlFormat: options.htmlFormat,
    htmlSelector: options.htmlSelector,
    renderMode: options.renderMode,
    proxyConfig: options.proxyConfig?.trim() || DEFAULT_PROXY_CONFIG,
    requestId: options.requestId,
  });
  const lines: string[] = [`curl -X GET ${shellQuote(fullUrl)} \\`, '  -H "Authorization: Bearer ${APICLAY_API_KEY}"'];
  for (const [k, v] of Object.entries(headers)) {
    lines[lines.length - 1] += " \\";
    lines.push(`  -H ${shellQuote(`${k}: ${v}`)}`);
  }
  return lines.join("\n");
}

export function generateJavaScriptSnippet(options: SnippetOptions, typescript = false): string {
  const method = validateMethod(options.method);
  const fullUrl = buildGatewayUrl(options.baseUrl ?? DEFAULT_BASE_URL, options.vendor, options.path, options.query);
  const mergedHeaders = mergeSnippetHeaders(options);

  const headerLines = ["    Authorization: `Bearer ${apiKey}`"];
  const hasContentType = Object.keys(mergedHeaders).some((k) => k.toLowerCase() === "content-type");
  if (method !== "GET" && method !== "HEAD" && options.body !== undefined && !hasContentType) {
    headerLines.push('    "Content-Type": "application/json"');
  }
  for (const [k, v] of Object.entries(mergedHeaders)) {
    headerLines.push(`    ${JSON.stringify(k)}: ${JSON.stringify(v)}`);
  }

  const lines: string[] = [
    `const apiKey${typescript ? ": string | undefined" : ""} = process.env.APICLAY_API_KEY;`,
    'if (!apiKey) throw new Error("Set APICLAY_API_KEY in your environment");',
    "",
    `const response = await fetch(${JSON.stringify(fullUrl)}, {`,
    `  method: ${JSON.stringify(method)},`,
    "  headers: {",
    headerLines.join(",\n"),
    "  },",
  ];
  if (method !== "GET" && options.body !== undefined) {
    lines.push(`  body: JSON.stringify(${JSON.stringify(options.body, null, 2).replace(/\n/g, "\n  ")}),`);
  }
  lines.push(
    "});",
    "if (!response.ok) throw new Error(`HTTP ${response.status}: ${await response.text()}`);",
    `const data${typescript ? ": unknown" : ""} = await response.json();`,
    "console.log(data);",
  );
  return lines.join("\n");
}

export function generatePythonSnippet(options: SnippetOptions): string {
  const method = validateMethod(options.method);
  const baseRouteUrl = buildGatewayUrl(options.baseUrl ?? DEFAULT_BASE_URL, options.vendor, options.path);
  const mergedHeaders = mergeSnippetHeaders(options);

  const lines: string[] = [
    "import os",
    "import requests",
    "",
    'api_key = os.environ["APICLAY_API_KEY"]',
    `url = ${JSON.stringify(baseRouteUrl)}`,
    "headers = {",
    '    "Authorization": f"Bearer {api_key}",',
  ];
  for (const [k, v] of Object.entries(mergedHeaders)) {
    lines.push(`    ${JSON.stringify(k)}: ${JSON.stringify(v)},`);
  }
  lines.push("}");

  const args = [JSON.stringify(method), "url", "headers=headers"];
  if (options.query && Object.keys(options.query).length > 0) {
    lines.push(`params = ${JSON.stringify(options.query, null, 4)}`);
    args.push("params=params");
  }
  if (method !== "GET" && options.body !== undefined) {
    lines.push(`payload = ${JSON.stringify(options.body, null, 4)}`);
    args.push("json=payload");
  }
  args.push("timeout=120");
  lines.push(
    "",
    `response = requests.request(${args.join(", ")})`,
    "response.raise_for_status()",
    "print(response.json())",
  );
  return lines.join("\n");
}

export function generateClientAppSnippet(options: {
  appId: string;
  vendor: string;
  path: string;
  method?: HttpMethod | string;
  params?: Record<string, unknown>;
  baseUrl?: string;
}): string {
  const appId = validateClientAppId(options.appId);
  const vendor = validateVendor(options.vendor);
  const routePath = normalizeRoutePath(options.path);
  const method = validateMethod(options.method);
  const baseUrl = validateBaseUrl(options.baseUrl ?? DEFAULT_BASE_URL);

  const startOptions: Record<string, unknown> = { appId };
  if (baseUrl !== DEFAULT_BASE_URL) {
    startOptions.baseUrl = baseUrl;
  }
  const paramsJson =
    options.params && Object.keys(options.params).length > 0 ? JSON.stringify(options.params, null, 2) : "{}";
  const callExpr =
    method === "GET"
      ? `await ApiClay.call(${JSON.stringify(`${vendor}/${routePath}`)}, ${paramsJson})`
      : `await ApiClay.call(${JSON.stringify(`${vendor}/${routePath}`)}, ${paramsJson}, { method: ${JSON.stringify(method)} })`;

  return [
    "// Browser-only ApiClay Client App snippet (use 'use client' in Next.js).",
    "// Public App ID (app_...) only - never put a secret apiclay_* API key in frontend code.",
    'import { ApiClay, ApiClayError } from "@apiclay/web";',
    "",
    `ApiClay.start(${JSON.stringify(startOptions, null, 2)});`,
    "",
    "try {",
    `  const data = ${callExpr};`,
    "  console.log(data);",
    "} catch (err) {",
    "  if (err instanceof ApiClayError) {",
    "    console.error(err.code, err.message, err.status, err.retryAfter);",
    "  } else {",
    "    throw err;",
    "  }",
    "}",
  ].join("\n");
}

export function generateMcpConfigJson(baseUrl = DEFAULT_BASE_URL): string {
  const mcpUrl = buildMcpUrl(baseUrl);
  return JSON.stringify(
    {
      mcpServers: {
        apiclay: {
          url: mcpUrl,
          headers: {
            Authorization: "Bearer ${env:APICLAY_API_KEY}",
          },
        },
      },
    },
    null,
    2,
  );
}

export function formatDescribeMarkdown(doc: McpDescribeOutput): string {
  const lines: string[] = [
    `# ${doc.title || doc.vendor}`,
    "",
    doc.short_description ? `> ${doc.short_description}` : "",
    "",
    `- **Vendor:** \`${doc.vendor}\``,
    `- **Call Prefix:** \`${doc.call_path_prefix}\``,
    `- **Datasource:** \`${doc.datasource_type}\``,
    `- **Pricing:** \`${doc.pricing.credits_per_call}\` credits/call (trial: \`${doc.pricing.trial_requests}\`)`,
  ];

  if (doc.about) {
    lines.push("", "## About", "", doc.about);
  }

  lines.push("", `## Routes (${doc.routes.length}${doc.truncated ? "+" : ""})`);
  for (const r of doc.routes) {
    lines.push("", `### \`${r.method.toUpperCase()} ${r.path}\`${r.name ? ` - ${r.name}` : ""}`);
    if (r.browser_note) lines.push(`- **Browser:** ${r.browser_note}`);
    if (r.proxy_note) lines.push(`- **Proxy:** ${r.proxy_note}`);
    if (r.query && r.query.length > 0) {
      lines.push("- **Query:** " + r.query.map((f) => `\`${f.name}\`${f.required ? "*" : ""}`).join(", "));
    }
    if (r.headers && r.headers.length > 0) {
      lines.push("- **Headers:** " + r.headers.map((f) => `\`${f.name}\`${f.required ? "*" : ""}`).join(", "));
    }
    lines.push("", "```json", JSON.stringify(r.example, null, 2), "```");
  }

  if (doc.notes.length > 0) {
    lines.push("", "## Notes");
    for (const note of doc.notes) {
      lines.push(`- ${note}`);
    }
  }
  return lines.join("\n");
}

export function formatGatewayResultMarkdown(res: GatewayResponse<unknown>, label: string): string {
  const billingParts: string[] = [];
  if (res.billing.extractCost) billingParts.push(`Extract: \`${res.billing.extractCost}\` cr`);
  if (res.billing.browserFee) billingParts.push(`Browser: \`${res.billing.browserFee}\` cr`);
  if (res.billing.proxyFee) billingParts.push(`Proxy: \`${res.billing.proxyFee}\` cr`);
  if (res.billing.dataBytes) billingParts.push(`Bytes: \`${res.billing.dataBytes}\``);

  const headerLines = [`## ${label}`, "", `**HTTP ${res.status}** · \`${res.contentType || "unknown"}\``];
  if (billingParts.length > 0) {
    headerLines.push("", billingParts.join(" · "));
  }
  headerLines.push("", "---", "");

  if (res.isBinary) {
    const bytes = res.byteLength ?? res.binaryData?.byteLength ?? 0;
    const mime = res.contentType.split(";")[0].trim().toLowerCase() || "application/octet-stream";
    headerLines.push(`Binary response received: \`${mime}\` (${bytes.toLocaleString()} bytes).`);
    if (/^image\/(png|jpeg|jpg|webp|gif)$/.test(mime) && bytes > 0 && bytes <= MAX_PREVIEW_IMAGE_BYTES) {
      const previewB64 =
        res.binaryBase64 ?? (res.binaryData ? Buffer.from(res.binaryData).toString("base64") : undefined);
      if (previewB64) {
        headerLines.push("", `![Binary response preview](data:${mime};base64,${previewB64})`);
      }
    } else {
      headerLines.push("", "Use **Save Binary File to Downloads** in the Action Panel to save this file.");
    }
    return headerLines.join("\n");
  }

  const isMarkdown = res.contentType.toLowerCase().includes("markdown");
  const bodyBlock = isMarkdown
    ? String(res.data)
    : ["```json", typeof res.data === "string" ? res.data : JSON.stringify(res.data, null, 2), "```"].join("\n");

  headerLines.push(bodyBlock);
  return headerLines.join("\n");
}

export function formatBatchExtractMarkdown(lines: BatchExtractLine[]): string {
  const out: string[] = [`## Batch Extract (${lines.length} URL${lines.length === 1 ? "" : "s"})`, ""];
  for (const line of lines) {
    const statusBadge = line.error ? `ERROR (${line.error})` : `HTTP ${line.status}`;
    out.push(`### ${line.index + 1}. ${line.url} - ${statusBadge}`);
    if (line.error) {
      out.push(`> ${line.message ?? line.error}`);
    } else if (typeof line.result === "string") {
      out.push("", line.result.slice(0, 4000));
    } else {
      out.push("", "```json", JSON.stringify(line.result, null, 2).slice(0, 4000), "```");
    }
    out.push("");
  }
  return out.join("\n");
}

export function formatClientAppDetailMarkdown(detail: ClientAppsListOutput): string {
  const app = detail.app;
  if (!app) {
    return "No Client App details returned.";
  }
  const lines: string[] = [
    `# ${app.name || app.app_id}`,
    "",
    `- **App ID:** \`${app.app_id}\``,
    `- **Platform:** \`${app.platform}\``,
    `- **Status:** \`${app.paused ? "paused" : "active"}\``,
  ];
  if (app.local_calls_per_hour !== undefined) {
    lines.push(`- **Localhost Limit:** \`${app.local_calls_per_hour} calls/hr\``);
  }
  if (app.spend_alert_credits_per_day !== undefined) {
    lines.push(`- **Daily Spend Alert:** \`${app.spend_alert_credits_per_day} credits\``);
  }
  if (detail.today) {
    lines.push(
      `- **Today (UTC):** \`${detail.today.calls}\` calls, \`${detail.today.errors}\` errors, \`${detail.today.credits_spent}\` credits`,
    );
  }
  if (app.web_origins && app.web_origins.length > 0) {
    lines.push("", "## Allowed Web Origins", "");
    for (const origin of app.web_origins) lines.push(`- \`${origin}\``);
  }
  if (app.routes && app.routes.length > 0) {
    lines.push("", "## Allowed Routes", "");
    for (const r of app.routes) {
      const p = r.path.startsWith("/") ? r.path : `/${r.path}`;
      lines.push(`- \`${r.method.toUpperCase()} ${r.vendor}${p}\``);
    }
  }
  if (detail.sdks && detail.sdks.length > 0) {
    lines.push("", "## SDK Snippets");
    for (const sdk of detail.sdks) {
      const codeBody = [sdk.start_code, sdk.call_code?.trim()]
        .filter((part): part is string => Boolean(part && part.length > 0))
        .join("\n\n");
      lines.push("", `### ${sdk.sdk}`, "", `Install: \`${sdk.install}\``, "", "```ts", codeBody, "```");
    }
  }
  return lines.join("\n");
}
