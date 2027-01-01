import {
  Action,
  ActionPanel,
  Detail,
  Form,
  Icon,
  Toast,
  getPreferenceValues,
  showToast,
  useNavigation,
} from "@raycast/api";
import { useState } from "react";
import {
  DEFAULT_PROXY_CONFIG,
  HTML_OUTPUT_FORMATS,
  HTTP_METHODS,
  RENDER_MODES,
  generateClientAppSnippet,
  generateCurlSnippet,
  generateExtractCurlSnippet,
  generateJavaScriptSnippet,
  generateMcpConfigJson,
  generatePythonSnippet,
  parseJsonObjectInput,
  type ApiClayPreferences,
} from "./lib/apiclay";

type SnippetKind = "curl" | "js" | "ts" | "python" | "client-app" | "extract-curl" | "mcp-json";

interface SnippetFormValues {
  kind: SnippetKind;
  vendor: string;
  path: string;
  method: string;
  appId: string;
  paramsJson: string;
  targetUrl: string;
  htmlFormat: string;
  renderMode: string;
  htmlSelector: string;
}

const FENCE_BY_KIND: Record<SnippetKind, string> = {
  curl: "bash",
  js: "javascript",
  ts: "typescript",
  python: "python",
  "client-app": "typescript",
  "extract-curl": "bash",
  "mcp-json": "json",
};

export default function GenerateSnippetCommand() {
  const prefs = getPreferenceValues<ApiClayPreferences>();
  const { push } = useNavigation();
  const [kind, setKind] = useState<SnippetKind>("client-app");

  async function handleSubmit(values: SnippetFormValues) {
    try {
      let code: string;
      const parsedParams = parseJsonObjectInput(values.paramsJson, "Parameters JSON");

      if (values.kind === "mcp-json") {
        code = generateMcpConfigJson(prefs.baseUrl);
      } else if (values.kind === "extract-curl") {
        code = generateExtractCurlSnippet({
          baseUrl: prefs.baseUrl,
          url: values.targetUrl,
          htmlFormat: values.htmlFormat,
          renderMode: values.renderMode,
          htmlSelector: values.htmlSelector.trim() || undefined,
          proxyConfig: prefs.defaultProxyConfig?.trim() || DEFAULT_PROXY_CONFIG,
        });
      } else if (values.kind === "client-app") {
        code = generateClientAppSnippet({
          appId: values.appId,
          vendor: values.vendor,
          path: values.path,
          method: values.method,
          params: parsedParams,
          baseUrl: prefs.baseUrl,
        });
      } else {
        const opts = {
          baseUrl: prefs.baseUrl,
          vendor: values.vendor,
          path: values.path,
          method: values.method,
          query:
            values.method === "GET"
              ? (parsedParams as Record<string, string | number | boolean> | undefined)
              : undefined,
          body: values.method !== "GET" ? parsedParams : undefined,
        };
        if (values.kind === "curl") {
          code = generateCurlSnippet(opts);
        } else if (values.kind === "js") {
          code = generateJavaScriptSnippet(opts, false);
        } else if (values.kind === "ts") {
          code = generateJavaScriptSnippet(opts, true);
        } else {
          code = generatePythonSnippet(opts);
        }
      }

      const fence = FENCE_BY_KIND[values.kind];
      push(
        <Detail
          navigationTitle={`ApiClay Snippet (${values.kind})`}
          markdown={`\`\`\`${fence}\n${code}\n\`\`\``}
          actions={
            <ActionPanel>
              <Action.CopyToClipboard title="Copy Snippet" content={code} />
              <Action.Paste title="Paste into Active App" content={code} />
            </ActionPanel>
          }
        />,
      );
    } catch (err) {
      await showToast({
        style: Toast.Style.Failure,
        title: "Could not generate snippet",
        message: err instanceof Error ? err.message : String(err),
      });
    }
  }

  return (
    <Form
      actions={
        <ActionPanel>
          <Action.SubmitForm title="Generate Snippet" icon={Icon.Code} onSubmit={handleSubmit} />
        </ActionPanel>
      }
    >
      <Form.Dropdown id="kind" title="Snippet Type" value={kind} onChange={(v) => setKind(v as SnippetKind)}>
        <Form.Dropdown.Item value="client-app" title="@apiclay/web Client App (Browser-Safe App ID)" />
        <Form.Dropdown.Item value="curl" title="cURL (Gateway Route)" />
        <Form.Dropdown.Item value="ts" title="TypeScript (fetch)" />
        <Form.Dropdown.Item value="js" title="JavaScript (fetch)" />
        <Form.Dropdown.Item value="python" title="Python (requests)" />
        <Form.Dropdown.Item value="extract-curl" title="cURL (URL Extract)" />
        <Form.Dropdown.Item value="mcp-json" title="MCP Server Config (JSON)" />
      </Form.Dropdown>

      {kind === "client-app" && (
        <Form.TextField
          id="appId"
          title="Public Client App ID (app_...)"
          defaultValue={prefs.defaultClientAppId?.trim() || "app_YOUR_WEB_ID"}
          info="Public App ID from https://apiclay.com/dashboard/client-apps. Secret apiclay_* keys are rejected."
        />
      )}

      {kind !== "extract-curl" && kind !== "mcp-json" && (
        <>
          <Form.TextField id="vendor" title="Vendor" placeholder="recipes" />
          <Form.TextField id="path" title="Route Path" placeholder="search" />
          <Form.Dropdown id="method" title="HTTP Method" defaultValue="GET">
            {HTTP_METHODS.map((m) => (
              <Form.Dropdown.Item key={m} value={m} title={m} />
            ))}
          </Form.Dropdown>
          <Form.TextArea id="paramsJson" title="Params / Body (JSON)" placeholder='{"q": "paneer"}' />
        </>
      )}

      {kind === "extract-curl" && (
        <>
          <Form.TextField id="targetUrl" title="Target URL" placeholder="https://example.com" />
          <Form.Dropdown
            id="htmlFormat"
            title="Output Format"
            defaultValue="markdown"
            info="HTML output format (Header X-ApiClay-Html)."
          >
            {HTML_OUTPUT_FORMATS.map((fmt) => (
              <Form.Dropdown.Item key={fmt} value={fmt} title={fmt} />
            ))}
          </Form.Dropdown>
          <Form.Dropdown
            id="renderMode"
            title="JavaScript Rendering"
            defaultValue="auto"
            info="Browser rendering mode (Header X-ApiClay-Render)."
          >
            {RENDER_MODES.map((mode) => (
              <Form.Dropdown.Item key={mode} value={mode} title={mode} />
            ))}
          </Form.Dropdown>
          <Form.TextField
            id="htmlSelector"
            title="CSS Selector (Optional)"
            placeholder="main article"
            info="Optional CSS selector to scope extracted HTML (Header X-ApiClay-Html-Selector)."
          />
        </>
      )}
    </Form>
  );
}
