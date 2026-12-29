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
  DEFAULT_PROXY_CONFIG,
  HTML_OUTPUT_FORMATS,
  RENDER_MODES,
  attachOwnProxyIfHostMatches,
  formatBatchExtractMarkdown,
  formatGatewayResultMarkdown,
  generateExtractCurlSnippet,
  inferBinaryExtension,
  ownProxyFromPreferences,
  type ApiClayPreferences,
} from "./lib/apiclay";

interface ExtractFormValues {
  urlsText: string;
  htmlFormat: string;
  renderMode: string;
  htmlSelector: string;
  useOwnProxy: boolean;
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
        message: "Enter 1 URL or up to 20 URLs separated by line breaks for batch extraction.",
      });
      return;
    }

    let resolvedProxy: string | Record<string, unknown>;
    try {
      if (values.useOwnProxy) {
        const attached = attachOwnProxyIfHostMatches(
          values.proxyConfig.trim() || undefined,
          ownProxyFromPreferences(prefs),
          true
        );
        if (!attached) return;
        resolvedProxy = attached;
      } else {
        resolvedProxy = values.proxyConfig.trim() || prefs.defaultProxyConfig?.trim() || DEFAULT_PROXY_CONFIG;
      }
    } catch (err) {
      await showToast({
        style: Toast.Style.Failure,
        title: "Invalid proxy settings",
        message: err instanceof Error ? err.message : String(err),
      });
      return;
    }

    const confirmed = await confirmAlert({
      title: `Extract ${urls.length} URL${urls.length === 1 ? "" : "s"}?`,
      message: `Format: ${values.htmlFormat}, render: ${values.renderMode}. Uses credits per extracted URL plus browser/proxy fees when used; failed URLs are refunded.`,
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
          proxyConfig: resolvedProxy,
          requestId: values.requestId.trim() || undefined,
        });
        const markdown = formatGatewayResultMarkdown(res, `Extract: ${urls[0]}`);
        const curlProxy = values.useOwnProxy
          ? undefined
          : typeof resolvedProxy === "string"
            ? resolvedProxy
            : JSON.stringify(resolvedProxy);
        const curl = generateExtractCurlSnippet({
          baseUrl: prefs.baseUrl,
          url: urls[0],
          htmlFormat: values.htmlFormat,
          renderMode: values.renderMode,
          htmlSelector: values.htmlSelector.trim() || undefined,
          proxyConfig: curlProxy,
          requestId: values.requestId.trim() || undefined,
        });

        async function saveBinaryToDownloads() {
          if (!res.binaryData) return;
          try {
            const ext = inferBinaryExtension(res.contentType);
            const downloadsDir = path.join(os.homedir(), "Downloads");
            mkdirSync(downloadsDir, { recursive: true });
            const outPath = path.join(downloadsDir, `apiclay-extract-${Date.now()}.${ext}`);
            writeFileSync(outPath, res.binaryData);
            await showToast({ style: Toast.Style.Success, title: "Saved Binary File", message: outPath });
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
            navigationTitle="Extract Result"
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
                  <Action.CopyToClipboard title="Copy Extracted Output" content={res.rawText} />
                )}
                <Action.CopyToClipboard title="Copy Extract cURL" content={curl} />
              </ActionPanel>
            }
          />
        );
      } else {
        const batch = await client.extractBatch({
          urls,
          proxy: resolvedProxy,
          outputMode: values.htmlFormat,
          renderMode: values.renderMode,
          htmlSelector: values.htmlSelector.trim() || undefined,
          requestId: values.requestId.trim() || undefined,
        });
        const markdown = formatBatchExtractMarkdown(batch.lines);
        const ndjsonText = batch.lines.map((l) => JSON.stringify(l)).join("\n");

        push(
          <Detail
            navigationTitle={`Batch Extract (${batch.lines.length})`}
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
        placeholder="https://example.com&#10;(Enter up to 20 URLs, one per line)"
        info="Requests time out after 30s. For slow pages or large batches, use Websets."
      />
      <Form.Dropdown
        id="htmlFormat"
        title="Output Format"
        defaultValue="markdown"
        info="Optional format (Header X-ApiClay-Html; defaults to markdown)."
      >
        {[...HTML_OUTPUT_FORMATS, "screenshot", "screenshot_full", "pdf"].map((fmt) => (
          <Form.Dropdown.Item key={fmt} value={fmt} title={fmt} />
        ))}
      </Form.Dropdown>
      <Form.Dropdown
        id="renderMode"
        title="JavaScript Rendering"
        defaultValue="auto"
        info="Optional render mode (Header X-ApiClay-Render; defaults to auto)."
      >
        {RENDER_MODES.map((mode) => (
          <Form.Dropdown.Item key={mode} value={mode} title={mode} />
        ))}
      </Form.Dropdown>
      <Form.TextField
        id="htmlSelector"
        title="CSS Selector (Optional)"
        placeholder="main article"
        info="Leave blank to extract the full page (Header X-ApiClay-Html-Selector)."
      />
      <Form.Checkbox
        id="useOwnProxy"
        label="Use my own proxy (from Raycast Keychain preferences)"
        defaultValue={false}
        info="Uses your saved Own Proxy Host:Port, username, and Keychain password instead of ApiClay's managed proxy."
      />
      <Form.TextField
        id="proxyConfig"
        title="Proxy Settings (Optional JSON)"
        placeholder={prefs.defaultProxyConfig?.trim() || DEFAULT_PROXY_CONFIG}
        info="Leave blank to use your default managed proxy (Header X-Proxy-Config). Never write a proxy password here."
      />
      <Form.TextField
        id="requestId"
        title="Idempotency Key (Optional)"
        placeholder="Optional retry ID"
        info="Sent as Header X-Request-ID for safe retries."
      />
    </Form>
  );
}
