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
  DEFAULT_PROXY_CONFIG,
  HTML_OUTPUT_FORMATS,
  RENDER_MODES,
  formatBatchExtractMarkdown,
  formatGatewayResultMarkdown,
  generateExtractCurlSnippet,
  type ApiClayPreferences,
} from "./lib/apiclay";

interface ExtractFormValues {
  urlsText: string;
  htmlFormat: string;
  renderMode: string;
  htmlSelector: string;
  proxyConfig: string;
  requestId: string;
}

export default function ExtractUrlCommand() {
  const prefs = getPreferenceValues<ApiClayPreferences>();
  const { push } = useNavigation();
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(values: ExtractFormValues) {
    const urls = values.urlsText
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line.length > 0);

    if (urls.length === 0) {
      await showToast({
        style: Toast.Style.Failure,
        title: "Missing URL",
        message: "Enter 1 URL (GET) or up to 20 URLs separated by newlines (POST batch).",
      });
      return;
    }

    const proxyConfig = values.proxyConfig.trim() || prefs.defaultProxyConfig?.trim() || DEFAULT_PROXY_CONFIG;
    const confirmed = await confirmAlert({
      title: `Extract ${urls.length} URL${urls.length === 1 ? "" : "s"} via /v1/api/apiclay/extract?`,
      message: `Format: ${values.htmlFormat}, Render: ${values.renderMode}. Billed per extracted URL plus browser/proxy fees when used; failed URLs are refunded.`,
      primaryAction: { title: "Extract", style: Alert.ActionStyle.Default },
    });
    if (!confirmed) return;

    setIsSubmitting(true);
    try {
      const client = new ApiClayClient({ apiKey: prefs.apiKey, baseUrl: prefs.baseUrl });

      if (urls.length === 1) {
        const res = await client.extractUrl({
          url: urls[0],
          htmlFormat: values.htmlFormat,
          renderMode: values.renderMode,
          htmlSelector: values.htmlSelector.trim() || undefined,
          proxyConfig,
          requestId: values.requestId.trim() || undefined,
        });
        const markdown = formatGatewayResultMarkdown(res, `Extract: ${urls[0]}`);
        const curl = generateExtractCurlSnippet({
          baseUrl: prefs.baseUrl,
          url: urls[0],
          htmlFormat: values.htmlFormat,
          renderMode: values.renderMode,
          htmlSelector: values.htmlSelector.trim() || undefined,
          proxyConfig,
          requestId: values.requestId.trim() || undefined,
        });

        push(
          <Detail
            navigationTitle="ApiClay Extract Result"
            markdown={markdown}
            actions={
              <ActionPanel>
                <Action.CopyToClipboard title="Copy Extracted Output" content={res.rawText} />
                <Action.CopyToClipboard title="Copy Extract cURL" content={curl} />
              </ActionPanel>
            }
          />
        );
      } else {
        const batch = await client.extractBatch({
          urls,
          proxy: proxyConfig,
          outputMode: values.htmlFormat,
          renderMode: values.renderMode,
          htmlSelector: values.htmlSelector.trim() || undefined,
          requestId: values.requestId.trim() || undefined,
        });
        const markdown = formatBatchExtractMarkdown(batch.lines);
        const ndjsonText = batch.lines.map((l) => JSON.stringify(l)).join("\n");

        push(
          <Detail
            navigationTitle={`ApiClay Batch Extract (${batch.lines.length})`}
            markdown={markdown}
            actions={
              <ActionPanel>
                <Action.CopyToClipboard title="Copy NDJSON Results" content={ndjsonText} />
              </ActionPanel>
            }
          />
        );
      }
    } catch (err) {
      await showToast({
        style: Toast.Style.Failure,
        title: "Extraction failed",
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
          <Action.SubmitForm title="Extract URL(s)" icon={Icon.Globe} onSubmit={handleSubmit} />
        </ActionPanel>
      }
    >
      <Form.TextArea
        id="urlsText"
        title="URL(s)"
        placeholder="https://example.com&#10;(Enter up to 20 URLs, one per line, for batch NDJSON extraction)"
      />
      <Form.Dropdown id="htmlFormat" title="Output Format (X-ApiClay-Html)" defaultValue="markdown">
        {HTML_OUTPUT_FORMATS.map((fmt) => (
          <Form.Dropdown.Item key={fmt} value={fmt} title={fmt} />
        ))}
      </Form.Dropdown>
      <Form.Dropdown id="renderMode" title="Render Mode (X-ApiClay-Render)" defaultValue="auto">
        {RENDER_MODES.map((mode) => (
          <Form.Dropdown.Item key={mode} value={mode} title={mode} />
        ))}
      </Form.Dropdown>
      <Form.TextField id="htmlSelector" title="CSS Selector (Optional)" placeholder="main article" />
      <Form.TextField
        id="proxyConfig"
        title="X-Proxy-Config (Required)"
        defaultValue={prefs.defaultProxyConfig?.trim() || DEFAULT_PROXY_CONFIG}
      />
      <Form.TextField id="requestId" title="X-Request-ID (Optional)" placeholder="Idempotency key for safe retries" />
    </Form>
  );
}
