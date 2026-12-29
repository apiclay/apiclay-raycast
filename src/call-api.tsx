import {
  Action,
  ActionPanel,
  Alert,
  Detail,
  Form,
  Icon,
  Toast,
  confirmAlert,
  getPreferenceValues,
  showToast,
  useNavigation,
} from "@raycast/api";
import { mkdirSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { useState } from "react";
import {
  ApiClayClient,
  HTTP_METHODS,
  RENDER_MODES,
  ROUTE_HTML_OUTPUT_FORMATS,
  attachOwnProxyIfHostMatches,
  formatGatewayResultMarkdown,
  generateCurlSnippet,
  inferBinaryExtension,
  ownProxyFromPreferences,
  parseJsonObjectInput,
  parseJsonValueInput,
  type ApiClayPreferences,
} from "./lib/apiclay";

interface CallApiFormValues {
  vendor: string;
  path: string;
  method: string;
  queryJson: string;
  headersJson: string;
  bodyJson: string;
  htmlFormat: string;
  htmlSelector: string;
  renderMode: string;
  useOwnProxy: boolean;
  proxyConfig: string;
  requestId: string;
}

export default function CallApiCommand() {
  const prefs = getPreferenceValues<ApiClayPreferences>();
  const { push } = useNavigation();
  const [method, setMethod] = useState("GET");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(values: CallApiFormValues) {
    const vendor = values.vendor.trim();
    const routePath = values.path.trim();
    if (!vendor || !routePath) {
      await showToast({
        style: Toast.Style.Failure,
        title: "Missing fields",
        message: "Vendor username and route path are required.",
      });
      return;
    }

    const activeMethod = (values.method || method).toUpperCase();
    const rawBody = (values.bodyJson ?? "").trim();
    if ((activeMethod === "GET" || activeMethod === "HEAD") && rawBody) {
      await showToast({
        style: Toast.Style.Failure,
        title: "Request body not allowed",
        message: `Request body cannot be sent with ${activeMethod}. Choose another HTTP method, or clear Request Body.`,
      });
      return;
    }

    const confirmed = await confirmAlert({
      title: `Call ${activeMethod} ${vendor}/${routePath.replace(/^\/+/, "")}?`,
      message:
        "Runs a live API call (trial requests first, then plans, then credits; failed calls are refunded).",
      primaryAction: { title: "Call API", style: Alert.ActionStyle.Default },
    });
    if (!confirmed) return;

    setIsSubmitting(true);
    try {
      const queryObj = parseJsonObjectInput(values.queryJson, "Query Parameters") as
        | Record<string, string | number | boolean>
        | undefined;
      const extraHeaders = parseJsonObjectInput(values.headersJson, "Custom Headers") as
        | Record<string, string>
        | undefined;
      const bodyObj = rawBody ? parseJsonValueInput(rawBody, "Request Body") : undefined;
      const resolvedProxy = attachOwnProxyIfHostMatches(
        values.proxyConfig.trim() || undefined,
        ownProxyFromPreferences(prefs),
        Boolean(values.useOwnProxy)
      );

      const client = new ApiClayClient({ apiKey: prefs.apiKey, baseUrl: prefs.baseUrl });
      const res = await client.callRoute({
        vendor,
        path: routePath,
        method: activeMethod,
        query: queryObj,
        headers: extraHeaders,
        body: bodyObj,
        htmlFormat: values.htmlFormat || undefined,
        htmlSelector: values.htmlSelector.trim() || undefined,
        renderMode: values.renderMode || undefined,
        proxyConfig: resolvedProxy,
        requestId: values.requestId.trim() || undefined,
      });

      const label = `${activeMethod} ${vendor}/${routePath.replace(/^\/+/, "")}`;
      const markdown = formatGatewayResultMarkdown(res, label);
      // Never embed saved own-proxy password into a copyable cURL snippet
      const snippetProxy = values.useOwnProxy ? undefined : values.proxyConfig.trim() || undefined;
      const curl = generateCurlSnippet({
        baseUrl: prefs.baseUrl,
        vendor,
        path: routePath,
        method: activeMethod,
        query: queryObj,
        headers: extraHeaders,
        body: bodyObj,
        htmlFormat: values.htmlFormat || undefined,
        htmlSelector: values.htmlSelector.trim() || undefined,
        renderMode: values.renderMode || undefined,
        proxyConfig: snippetProxy,
        requestId: values.requestId.trim() || undefined,
      });

      async function saveBinaryToDownloads() {
        if (!res.binaryData) return;
        try {
          const ext = inferBinaryExtension(res.contentType);
          const safeName = `${vendor}-${routePath}`.replace(/[^A-Za-z0-9_-]+/g, "_").slice(0, 48);
          const downloadsDir = path.join(os.homedir(), "Downloads");
          mkdirSync(downloadsDir, { recursive: true });
          const outPath = path.join(downloadsDir, `apiclay-${safeName}-${Date.now()}.${ext}`);
          writeFileSync(outPath, res.binaryData);
          await showToast({
            style: Toast.Style.Success,
            title: "Saved Binary File",
            message: outPath,
          });
        } catch (saveErr) {
          await showToast({
            style: Toast.Style.Failure,
            title: "Failed to Save Binary File",
            message: saveErr instanceof Error ? saveErr.message : String(saveErr),
          });
        }
      }

      push(
        <Detail
          navigationTitle={label}
          markdown={markdown}
          actions={
            <ActionPanel>
              {res.isBinary && res.binaryData ? (
                <Action
                  title="Save Binary File to Downloads"
                  icon={Icon.Download}
                  onAction={saveBinaryToDownloads}
                />
              ) : (
                <Action.CopyToClipboard title="Copy Raw Response" content={res.rawText} />
              )}
              <Action.CopyToClipboard title="Copy cURL Command" content={curl} />
            </ActionPanel>
          }
        />
      );
    } catch (err) {
      await showToast({
        style: Toast.Style.Failure,
        title: "API call failed",
        message: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Form
      isLoading={isSubmitting}
      actions={
        <ActionPanel>
          <Action.SubmitForm title="Call API Route" icon={Icon.Play} onSubmit={handleSubmit} />
        </ActionPanel>
      }
    >
      <Form.TextField id="vendor" title="Vendor" placeholder="weather-vendor" />
      <Form.TextField id="path" title="Route Path" placeholder="forecast/daily" />
      <Form.Dropdown id="method" title="HTTP Method" value={method} onChange={setMethod}>
        {HTTP_METHODS.map((m) => (
          <Form.Dropdown.Item key={m} value={m} title={m} />
        ))}
      </Form.Dropdown>
      <Form.TextArea id="queryJson" title="Query Parameters (JSON)" placeholder='{"q": "san francisco"}' />
      {method !== "GET" && (
        <Form.TextArea id="bodyJson" title="Request Body (JSON)" placeholder='{"limit": 10}' />
      )}
      <Form.TextArea id="headersJson" title="Custom Headers (JSON)" placeholder='{"X-Custom": "value"}' />
      <Form.Separator />
      <Form.Dropdown
        id="htmlFormat"
        title="Output Format"
        defaultValue=""
        info="Optional HTML conversion mode (Header X-ApiClay-Html)."
      >
        <Form.Dropdown.Item value="" title="Default (none)" />
        {ROUTE_HTML_OUTPUT_FORMATS.map((fmt) => (
          <Form.Dropdown.Item key={fmt} value={fmt} title={fmt} />
        ))}
      </Form.Dropdown>
      <Form.TextField
        id="htmlSelector"
        title="CSS Selector"
        placeholder="main article"
        info="Optional CSS selector to scope extracted HTML (Header X-ApiClay-Html-Selector)."
      />
      <Form.Dropdown
        id="renderMode"
        title="JavaScript Rendering"
        defaultValue=""
        info="Optional browser rendering mode (Header X-ApiClay-Render)."
      >
        <Form.Dropdown.Item value="" title="Default (none)" />
        {RENDER_MODES.map((mode) => (
          <Form.Dropdown.Item key={mode} value={mode} title={mode} />
        ))}
      </Form.Dropdown>
      <Form.Checkbox
        id="useOwnProxy"
        label="Use my own proxy (from Raycast Keychain preferences)"
        defaultValue={false}
        info="Attaches your saved Own Proxy Host:Port, username, and Keychain password safely."
      />
      <Form.TextField
        id="proxyConfig"
        title="Proxy Settings (Optional JSON)"
        placeholder='{"apiclay":"residential","country":"US","cap_bytes":2000000}'
        info="Optional non-secret proxy JSON (Header X-Proxy-Config). Never write a proxy password here."
      />
      <Form.TextField
        id="requestId"
        title="Idempotency Key (Optional)"
        placeholder="Optional retry ID"
        info="Sent as Header X-Request-ID for safe retries. Requests time out after 30s; use Websets for slow jobs."
      />
    </Form>
  );
}
