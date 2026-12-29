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
import { useState } from "react";
import {
  ApiClayClient,
  HTTP_METHODS,
  RENDER_MODES,
  ROUTE_HTML_OUTPUT_FORMATS,
  formatGatewayResultMarkdown,
  generateCurlSnippet,
  parseJsonObjectInput,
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
  proxyConfig: string;
  requestId: string;
}

export default function CallApiCommand() {
  const prefs = getPreferenceValues<ApiClayPreferences>();
  const { push } = useNavigation();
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

    const confirmed = await confirmAlert({
      title: `Execute ${values.method} /v1/api/${vendor}/${routePath.replace(/^\/+/, "")}?`,
      message:
        "This executes a live ApiClay gateway call billed to your account (trial -> plan -> credits; failed calls are refunded).",
      primaryAction: { title: "Execute Call", style: Alert.ActionStyle.Default },
    });
    if (!confirmed) return;

    setIsSubmitting(true);
    try {
      const queryObj = parseJsonObjectInput(values.queryJson, "Query JSON") as
        | Record<string, string | number | boolean>
        | undefined;
      const extraHeaders = parseJsonObjectInput(values.headersJson, "Headers JSON") as
        | Record<string, string>
        | undefined;
      const bodyObj = values.bodyJson.trim() ? JSON.parse(values.bodyJson) : undefined;

      const client = new ApiClayClient({ apiKey: prefs.apiKey, baseUrl: prefs.baseUrl });
      const res = await client.callRoute({
        vendor,
        path: routePath,
        method: values.method,
        query: queryObj,
        headers: extraHeaders,
        body: bodyObj,
        htmlFormat: values.htmlFormat || undefined,
        htmlSelector: values.htmlSelector.trim() || undefined,
        renderMode: values.renderMode || undefined,
        proxyConfig: values.proxyConfig.trim() || undefined,
        requestId: values.requestId.trim() || undefined,
      });

      const label = `${values.method} /v1/api/${vendor}/${routePath.replace(/^\/+/, "")}`;
      const markdown = formatGatewayResultMarkdown(res, label);
      const curl = generateCurlSnippet({
        baseUrl: prefs.baseUrl,
        vendor,
        path: routePath,
        method: values.method,
        query: queryObj,
        body: bodyObj,
        htmlFormat: values.htmlFormat || undefined,
        htmlSelector: values.htmlSelector.trim() || undefined,
        renderMode: values.renderMode || undefined,
        proxyConfig: values.proxyConfig.trim() || undefined,
        requestId: values.requestId.trim() || undefined,
      });

      push(
        <Detail
          navigationTitle={label}
          markdown={markdown}
          actions={
            <ActionPanel>
              <Action.CopyToClipboard title="Copy Raw Response" content={res.rawText} />
              <Action.CopyToClipboard title="Copy cURL Command" content={curl} />
            </ActionPanel>
          }
        />
      );
    } catch (err) {
      await showToast({
        style: Toast.Style.Failure,
        title: "ApiClay call failed",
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
          <Action.SubmitForm title="Call ApiClay Route" icon={Icon.Play} onSubmit={handleSubmit} />
        </ActionPanel>
      }
    >
      <Form.TextField id="vendor" title="Vendor" placeholder="weather-vendor" />
      <Form.TextField id="path" title="Route Path" placeholder="forecast/daily" />
      <Form.Dropdown id="method" title="HTTP Method" defaultValue="GET">
        {HTTP_METHODS.map((m) => (
          <Form.Dropdown.Item key={m} value={m} title={m} />
        ))}
      </Form.Dropdown>
      <Form.TextArea id="queryJson" title="Query Params (JSON)" placeholder='{"q": "san francisco"}' />
      <Form.TextArea id="bodyJson" title="Request Body (JSON)" placeholder='{"limit": 10}' />
      <Form.TextArea id="headersJson" title="Custom Headers (JSON)" placeholder='{"X-Custom": "value"}' />
      <Form.Separator />
      <Form.Dropdown id="htmlFormat" title="X-ApiClay-Html" defaultValue="">
        <Form.Dropdown.Item value="" title="Default (none)" />
        {ROUTE_HTML_OUTPUT_FORMATS.map((fmt) => (
          <Form.Dropdown.Item key={fmt} value={fmt} title={fmt} />
        ))}
      </Form.Dropdown>
      <Form.TextField id="htmlSelector" title="X-ApiClay-Html-Selector" placeholder="main article" />
      <Form.Dropdown id="renderMode" title="X-ApiClay-Render" defaultValue="">
        <Form.Dropdown.Item value="" title="Default (none)" />
        {RENDER_MODES.map((mode) => (
          <Form.Dropdown.Item key={mode} value={mode} title={mode} />
        ))}
      </Form.Dropdown>
      <Form.TextField
        id="proxyConfig"
        title="X-Proxy-Config (JSON)"
        placeholder='{"apiclay":"residential","country":"US","cap_bytes":2000000}'
      />
      <Form.TextField id="requestId" title="X-Request-ID (Idempotency)" placeholder="Optional retry ID" />
    </Form>
  );
}
