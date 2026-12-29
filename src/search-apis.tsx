import {
  Action,
  ActionPanel,
  Detail,
  Icon,
  List,
  Toast,
  getPreferenceValues,
  showToast,
} from "@raycast/api";
import { useEffect, useMemo, useState } from "react";
import {
  ApiClayClient,
  DATASOURCE_TYPES,
  HTTP_METHODS,
  formatDescribeMarkdown,
  generateClientAppSnippet,
  generateCurlSnippet,
  type ApiClayPreferences,
  type McpDescribeOutput,
  type McpSearchItem,
} from "./lib/apiclay";

function ApiDetailView({ vendor }: { vendor: string }) {
  const prefs = getPreferenceValues<ApiClayPreferences>();
  const [data, setData] = useState<McpDescribeOutput | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      try {
        const client = new ApiClayClient({ apiKey: prefs.apiKey, baseUrl: prefs.baseUrl });
        const result = await client.describeApi(vendor);
        if (!cancelled) {
          setData(result);
        }
      } catch (err) {
        if (!cancelled) {
          const message = err instanceof Error ? err.message : String(err);
          setError(message);
          await showToast({ style: Toast.Style.Failure, title: "Failed to describe API", message });
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [vendor, prefs.apiKey, prefs.baseUrl]);

  const markdown = useMemo(() => {
    if (error) return `## Error\n\n${error}`;
    if (!data) return "Loading route schemas and pricing...";
    return formatDescribeMarkdown(data);
  }, [data, error]);

  const firstRoute = data?.routes[0];
  const firstRouteMethod =
    firstRoute && (HTTP_METHODS as readonly string[]).includes(firstRoute.method.toUpperCase())
      ? firstRoute.method.toUpperCase()
      : "GET";
  const sampleCurl = useMemo(() => {
    if (!data || !firstRoute) return undefined;
    try {
      return generateCurlSnippet({
        baseUrl: prefs.baseUrl,
        vendor: data.vendor,
        path: firstRoute.path,
        method: firstRouteMethod,
      });
    } catch {
      return undefined;
    }
  }, [data, firstRoute, firstRouteMethod, prefs.baseUrl]);

  const sampleClientApp = useMemo(() => {
    if (!data || !firstRoute) return undefined;
    const appId = prefs.defaultClientAppId?.trim() || "app_YOUR_WEB_ID";
    try {
      return generateClientAppSnippet({
        appId,
        vendor: data.vendor,
        path: firstRoute.path,
        method: firstRouteMethod,
        baseUrl: prefs.baseUrl,
      });
    } catch {
      return undefined;
    }
  }, [data, firstRoute, firstRouteMethod, prefs.baseUrl, prefs.defaultClientAppId]);

  return (
    <Detail
      isLoading={isLoading}
      markdown={markdown}
      navigationTitle={data?.title || vendor}
      metadata={
        data ? (
          <Detail.Metadata>
            <Detail.Metadata.Label title="Vendor" text={data.vendor} />
            <Detail.Metadata.Label title="Type" text={data.datasource_type} />
            <Detail.Metadata.Label title="Visibility" text={data.visibility} />
            <Detail.Metadata.Label title="Credits / Call" text={String(data.pricing.credits_per_call)} />
            <Detail.Metadata.Label title="Trial Requests" text={String(data.pricing.trial_requests)} />
            <Detail.Metadata.Label title="Routes" text={String(data.routes.length)} />
            <Detail.Metadata.Link
              title="Marketplace Page"
              target={`https://apiclay.com/api/${encodeURIComponent(data.vendor)}`}
              text={`apiclay.com/api/${data.vendor}`}
            />
          </Detail.Metadata>
        ) : undefined
      }
      actions={
        <ActionPanel>
          <Action.CopyToClipboard title="Copy Vendor Username" content={vendor} />
          {sampleCurl && <Action.CopyToClipboard title="Copy First Route cURL" content={sampleCurl} />}
          {sampleClientApp && (
            <Action.CopyToClipboard title="Copy @apiclay/web Client App Snippet" content={sampleClientApp} />
          )}
          <Action.OpenInBrowser
            title="Open on ApiClay"
            url={`https://apiclay.com/api/${encodeURIComponent(vendor)}`}
          />
        </ActionPanel>
      }
    />
  );
}

export default function SearchApisCommand() {
  const prefs = getPreferenceValues<ApiClayPreferences>();
  const [searchText, setSearchText] = useState("");
  const [datasourceType, setDatasourceType] = useState("");
  const [items, setItems] = useState<McpSearchItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(async () => {
      setIsLoading(true);
      try {
        const client = new ApiClayClient({ apiKey: prefs.apiKey, baseUrl: prefs.baseUrl });
        const result = await client.searchApis({
          query: searchText.trim() || undefined,
          datasource_type: datasourceType || undefined,
          limit: 30,
        });
        if (!cancelled) {
          setItems(result.results);
        }
      } catch (err) {
        if (!cancelled) {
          setItems([]);
          await showToast({
            style: Toast.Style.Failure,
            title: "ApiClay search failed",
            message: err instanceof Error ? err.message : String(err),
          });
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    }, 250);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [searchText, datasourceType, prefs.apiKey, prefs.baseUrl]);

  return (
    <List
      isLoading={isLoading}
      searchBarPlaceholder="Search ApiClay APIs (free discovery via /v1/mcp)..."
      onSearchTextChange={setSearchText}
      throttle
      searchBarAccessory={
        <List.Dropdown tooltip="Filter by Datasource Type" value={datasourceType} onChange={setDatasourceType}>
          <List.Dropdown.Item title="All Types" value="" />
          {DATASOURCE_TYPES.map((ds) => (
            <List.Dropdown.Item key={ds} title={ds} value={ds} />
          ))}
        </List.Dropdown>
      }
    >
      <List.EmptyView
        icon={Icon.MagnifyingGlass}
        title="No matching ApiClay listings"
        description="Try another search query or check your ApiClay API key in preferences."
      />
      {items.map((item) => (
        <List.Item
          key={item.vendor}
          icon={Icon.Globe}
          title={item.title || item.vendor}
          subtitle={item.short_description || item.vendor}
          accessories={[
            { tag: `${item.pricing.credits_per_call} cr` },
            ...(item.pricing.trial_requests > 0 ? [{ tag: `${item.pricing.trial_requests} trial` }] : []),
            { text: `${item.route_count} routes` },
          ]}
          actions={
            <ActionPanel>
              <Action.Push
                title="Inspect Routes & Pricing"
                icon={Icon.Book}
                target={<ApiDetailView vendor={item.vendor} />}
              />
              <Action.CopyToClipboard title="Copy Vendor Username" content={item.vendor} />
              <Action.CopyToClipboard title="Copy Gateway Prefix" content={`/v1/api/${item.vendor}/`} />
              <Action.OpenInBrowser
                title="Open on ApiClay"
                url={`https://apiclay.com/api/${encodeURIComponent(item.vendor)}`}
              />
            </ActionPanel>
          }
        />
      ))}
    </List>
  );
}
