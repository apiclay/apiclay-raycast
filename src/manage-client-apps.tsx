import {
  Action,
  ActionPanel,
  Alert,
  Color,
  Detail,
  Form,
  Icon,
  List,
  Toast,
  confirmAlert,
  getPreferenceValues,
  showToast,
  useNavigation,
} from "@raycast/api";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  ApiClayClient,
  CLIENT_APP_PLATFORMS,
  HTTP_METHODS,
  formatClientAppDetailMarkdown,
  parseClientAppRoutesText,
  parseJsonObjectInput,
  parseStringListInput,
  type ApiClayPreferences,
  type ClientAppOut,
  type ClientAppsListOutput,
} from "./lib/apiclay";

function CreateClientAppForm({ onCreated }: { onCreated: () => void }) {
  const prefs = getPreferenceValues<ApiClayPreferences>();
  const { push } = useNavigation();
  const [platform, setPlatform] = useState("web");
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(values: { name: string; platform: string; routesText: string; originsText: string }) {
    setIsSubmitting(true);
    try {
      const routes = parseClientAppRoutesText(values.routesText);
      const origins = parseStringListInput(values.originsText);
      const client = new ApiClayClient({ apiKey: prefs.apiKey, baseUrl: prefs.baseUrl });
      const created = await client.createClientApp({
        name: values.name,
        platform: values.platform,
        routes,
        web_origins: values.platform === "web" && origins.length > 0 ? origins : undefined,
      });
      onCreated();
      const primarySdk = created.sdks?.[0];
      const primaryCallCode = primarySdk?.call_code?.trim() || undefined;
      const primaryBody = primarySdk ? [primarySdk.start_code, primaryCallCode].filter(Boolean).join("\n\n") : "";
      const fullSnippet = primarySdk ? `// Install: ${primarySdk.install}\n${primaryBody}` : created.app_id;
      const markdown = [
        `# Created Client App \`${created.app_id}\``,
        "",
        primarySdk
          ? `## ${primarySdk.sdk}\n\nInstall: \`${primarySdk.install}\`\n\n\`\`\`ts\n${primaryBody}\n\`\`\``
          : "",
      ].join("\n");

      push(
        <Detail
          navigationTitle={`Created ${created.app_id}`}
          markdown={markdown}
          actions={
            <ActionPanel>
              <Action.CopyToClipboard title="Copy SDK Snippet" content={fullSnippet} />
              <Action.Paste title="Paste SDK Snippet" content={fullSnippet} />
              <Action.CopyToClipboard title="Copy App ID" content={created.app_id} />
              {primaryCallCode && <Action.CopyToClipboard title="Copy Call Code" content={primaryCallCode} />}
            </ActionPanel>
          }
        />,
      );
    } catch (err) {
      await showToast({
        style: Toast.Style.Failure,
        title: "Create Client App Failed",
        message: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Form
      isLoading={isSubmitting}
      navigationTitle="Create Client App"
      actions={
        <ActionPanel>
          <Action.SubmitForm title="Create Client App" icon={Icon.Plus} onSubmit={handleSubmit} />
        </ActionPanel>
      }
    >
      <Form.TextField id="name" title="App Name" placeholder="Recipe Finder Web" />
      <Form.Dropdown id="platform" title="Platform" value={platform} onChange={setPlatform}>
        {CLIENT_APP_PLATFORMS.map((p) => (
          <Form.Dropdown.Item key={p} value={p} title={p} />
        ))}
      </Form.Dropdown>
      <Form.TextArea
        id="routesText"
        title="Allowed Routes"
        placeholder="GET recipes/search&#10;POST recipes/save"
        info="One route per line (or comma-separated) as METHOD vendor/path."
      />
      {platform === "web" && (
        <Form.TextArea
          id="originsText"
          title="Web Origins (Optional)"
          placeholder="https://recipes.example.com"
          info="One https:// origin per line. http://localhost works automatically."
        />
      )}
    </Form>
  );
}

function AddRoutesOriginsForm({ appId, onUpdated }: { appId: string; onUpdated: () => void }) {
  const prefs = getPreferenceValues<ApiClayPreferences>();
  const { pop } = useNavigation();
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(values: { routesText: string; originsText: string }) {
    setIsSubmitting(true);
    try {
      const routes = values.routesText.trim() ? parseClientAppRoutesText(values.routesText) : undefined;
      const origins = parseStringListInput(values.originsText);
      const client = new ApiClayClient({ apiKey: prefs.apiKey, baseUrl: prefs.baseUrl });
      await client.addClientAppRoutes({
        app_id: appId,
        routes,
        web_origins: origins.length > 0 ? origins : undefined,
      });
      await showToast({ style: Toast.Style.Success, title: `Updated ${appId}` });
      onUpdated();
      pop();
    } catch (err) {
      await showToast({
        style: Toast.Style.Failure,
        title: "Update Failed",
        message: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Form
      isLoading={isSubmitting}
      navigationTitle={`Add to ${appId}`}
      actions={
        <ActionPanel>
          <Action.SubmitForm title="Add Routes or Origins" icon={Icon.Plus} onSubmit={handleSubmit} />
        </ActionPanel>
      }
    >
      <Form.TextArea id="routesText" title="Routes to Add" placeholder="GET weather/forecast" />
      <Form.TextArea id="originsText" title="Web Origins to Add" placeholder="https://myapp.example.com" />
    </Form>
  );
}

function UpdateClientAppForm({ app, onUpdated }: { app: ClientAppOut; onUpdated: () => void }) {
  const prefs = getPreferenceValues<ApiClayPreferences>();
  const { pop } = useNavigation();
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(values: {
    paused: boolean;
    localCallsPerHour: string;
    spendAlert: string;
    removeOrigins: string;
    removeRoutes: string;
  }) {
    setIsSubmitting(true);
    try {
      const client = new ApiClayClient({ apiKey: prefs.apiKey, baseUrl: prefs.baseUrl });
      const removeOrigins = parseStringListInput(values.removeOrigins);
      const removeRoutes = values.removeRoutes.trim() ? parseClientAppRoutesText(values.removeRoutes) : undefined;

      await client.updateClientApp({
        app_id: app.app_id,
        paused: values.paused,
        local_calls_per_hour: values.localCallsPerHour.trim() ? Number(values.localCallsPerHour) : undefined,
        spend_alert_credits_per_day: values.spendAlert.trim() ? Number(values.spendAlert) : undefined,
        remove_web_origins: removeOrigins.length > 0 ? removeOrigins : undefined,
        remove_routes: removeRoutes,
      });
      await showToast({ style: Toast.Style.Success, title: `Saved Changes to ${app.app_id}` });
      onUpdated();
      pop();
    } catch (err) {
      await showToast({
        style: Toast.Style.Failure,
        title: "Update Failed",
        message: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Form
      isLoading={isSubmitting}
      navigationTitle={`Update ${app.app_id}`}
      actions={
        <ActionPanel>
          <Action.SubmitForm title="Save Client App Settings" icon={Icon.Check} onSubmit={handleSubmit} />
        </ActionPanel>
      }
    >
      <Form.Checkbox id="paused" label="Pause Client App" defaultValue={app.paused} />
      {app.platform === "web" && (
        <Form.TextField
          id="localCallsPerHour"
          title="Localhost Calls / Hour"
          defaultValue={app.local_calls_per_hour !== undefined ? String(app.local_calls_per_hour) : ""}
          placeholder="300 (0 disables localhost)"
        />
      )}
      <Form.TextField
        id="spendAlert"
        title="Daily Spend Alert (Credits)"
        defaultValue={app.spend_alert_credits_per_day !== undefined ? String(app.spend_alert_credits_per_day) : ""}
        placeholder="1 (0 disables alerts)"
      />
      <Form.TextArea id="removeOrigins" title="Remove Web Origins" placeholder="https://old.example.com" />
      <Form.TextArea id="removeRoutes" title="Remove Allowed Routes" placeholder="GET recipes/old" />
    </Form>
  );
}

function CallAsClientAppForm({ app }: { app: ClientAppOut }) {
  const prefs = getPreferenceValues<ApiClayPreferences>();
  const { push } = useNavigation();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isLoadingRoutes, setIsLoadingRoutes] = useState(!app.routes);
  const [allowedRoutes, setAllowedRoutes] = useState(app.routes ?? []);
  const firstRoute = allowedRoutes[0];
  const [selectedPreset, setSelectedPreset] = useState(firstRoute ? "0" : "custom");
  const [vendor, setVendor] = useState(firstRoute?.vendor ?? "");
  const [routePath, setRoutePath] = useState(firstRoute?.path ?? "");
  const [method, setMethod] = useState(firstRoute?.method?.toUpperCase() || "GET");
  const userEditedRef = useRef(false);

  useEffect(() => {
    if (app.routes && app.routes.length > 0) {
      setIsLoadingRoutes(false);
      return;
    }
    let cancelled = false;
    async function loadAppRoutes() {
      setIsLoadingRoutes(true);
      try {
        const client = new ApiClayClient({ apiKey: prefs.apiKey, baseUrl: prefs.baseUrl });
        const detail = await client.listClientApps({ app_id: app.app_id });
        const routes = detail.app?.routes ?? [];
        if (!cancelled && routes.length > 0) {
          setAllowedRoutes(routes);
          if (!userEditedRef.current) {
            setSelectedPreset("0");
            setVendor((prev) => (prev ? prev : routes[0].vendor));
            setRoutePath((prev) => (prev ? prev : routes[0].path));
            setMethod(routes[0].method.toUpperCase() || "GET");
          }
        }
      } catch {
        // Keep manual route entry available if detail fetch fails
      } finally {
        if (!cancelled) setIsLoadingRoutes(false);
      }
    }
    void loadAppRoutes();
    return () => {
      cancelled = true;
    };
  }, [app.app_id, app.routes, prefs.apiKey, prefs.baseUrl]);

  function handlePresetChange(val: string) {
    userEditedRef.current = true;
    setSelectedPreset(val);
    if (val !== "custom") {
      const idx = Number.parseInt(val, 10);
      const picked = allowedRoutes[idx];
      if (picked) {
        setVendor(picked.vendor);
        setRoutePath(picked.path);
        setMethod(picked.method.toUpperCase() || "GET");
      }
    }
  }

  function handleVendorChange(val: string) {
    userEditedRef.current = true;
    setVendor(val);
  }

  function handlePathChange(val: string) {
    userEditedRef.current = true;
    setRoutePath(val);
  }

  function handleMethodChange(val: string) {
    userEditedRef.current = true;
    setMethod(val);
  }

  async function handleSubmit(values: { vendor: string; path: string; method: string; paramsJson: string }) {
    const activeMethod = (values.method || method).toUpperCase();
    const activeVendor = (values.vendor || vendor).trim();
    const activePath = (values.path || routePath).trim();
    const confirmed = await confirmAlert({
      title: `Test Call as ${app.app_id}?`,
      message: `Runs a live call ${activeMethod} ${activeVendor}/${activePath.replace(/^\/+/, "")} enforcing this Client App's permission group and rate limits. Uses credits.`,
      primaryAction: { title: "Run Test Call", style: Alert.ActionStyle.Default },
    });
    if (!confirmed) return;

    setIsSubmitting(true);
    try {
      const parsed = parseJsonObjectInput(
        values.paramsJson,
        activeMethod === "GET" ? "Query Parameters" : "Request Body",
      );
      const client = new ApiClayClient({ apiKey: prefs.apiKey, baseUrl: prefs.baseUrl });
      const res = await client.callAsClientApp({
        app_id: app.app_id,
        vendor: activeVendor,
        path: activePath,
        method: activeMethod,
        query:
          activeMethod === "GET"
            ? (parsed as Record<string, string | number | boolean | undefined | null> | undefined)
            : undefined,
        body: activeMethod !== "GET" ? parsed : undefined,
      });
      const jsonText = JSON.stringify(res, null, 2);
      push(
        <Detail
          navigationTitle={`Client App Call (${app.app_id})`}
          markdown={`\`\`\`json\n${jsonText}\n\`\`\``}
          actions={
            <ActionPanel>
              <Action.CopyToClipboard title="Copy JSON Response" content={jsonText} />
            </ActionPanel>
          }
        />,
      );
    } catch (err) {
      await showToast({
        style: Toast.Style.Failure,
        title: "Client App Call Failed",
        message: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Form
      isLoading={isSubmitting || isLoadingRoutes}
      navigationTitle={`Test Call as ${app.app_id}`}
      actions={
        <ActionPanel>
          <Action.SubmitForm title="Run Test Call" icon={Icon.Play} onSubmit={handleSubmit} />
        </ActionPanel>
      }
    >
      {allowedRoutes.length > 0 && (
        <Form.Dropdown id="routePreset" title="Allowed Route" value={selectedPreset} onChange={handlePresetChange}>
          {allowedRoutes.map((r, idx) => (
            <Form.Dropdown.Item
              key={`${r.method}-${r.vendor}-${r.path}-${idx}`}
              value={String(idx)}
              title={`${r.method.toUpperCase()} ${r.vendor}${r.path.startsWith("/") ? r.path : `/${r.path}`}`}
            />
          ))}
          <Form.Dropdown.Item value="custom" title="Custom route..." />
        </Form.Dropdown>
      )}
      <Form.TextField id="vendor" title="Vendor" value={vendor} onChange={handleVendorChange} placeholder="recipes" />
      <Form.TextField id="path" title="Route Path" value={routePath} onChange={handlePathChange} placeholder="search" />
      <Form.Dropdown id="method" title="HTTP Method" value={method} onChange={handleMethodChange}>
        {HTTP_METHODS.map((m) => (
          <Form.Dropdown.Item key={m} value={m} title={m} />
        ))}
      </Form.Dropdown>
      <Form.TextArea
        id="paramsJson"
        title={method === "GET" ? "Query Parameters (JSON)" : "Request Body (JSON)"}
        placeholder='{"q": "paneer"}'
      />
    </Form>
  );
}

function ClientAppDetailView({ appId, onMutated }: { appId: string; onMutated: () => void }) {
  const prefs = getPreferenceValues<ApiClayPreferences>();
  const [detail, setDetail] = useState<ClientAppsListOutput | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const loadDetail = useCallback(async () => {
    setIsLoading(true);
    try {
      const client = new ApiClayClient({ apiKey: prefs.apiKey, baseUrl: prefs.baseUrl });
      const res = await client.listClientApps({ app_id: appId });
      setDetail(res);
    } catch (err) {
      await showToast({
        style: Toast.Style.Failure,
        title: "Failed to Load Client App",
        message: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setIsLoading(false);
    }
  }, [appId, prefs.apiKey, prefs.baseUrl]);

  useEffect(() => {
    void loadDetail();
  }, [loadDetail]);

  const primarySdk = detail?.sdks?.[0];
  const primaryCallCode = primarySdk?.call_code?.trim() || undefined;
  const fullSnippet = primarySdk
    ? `// Install: ${primarySdk.install}\n${[primarySdk.start_code, primaryCallCode].filter(Boolean).join("\n\n")}`
    : undefined;

  return (
    <Detail
      isLoading={isLoading}
      navigationTitle={detail?.app?.name || appId}
      markdown={detail ? formatClientAppDetailMarkdown(detail) : "Loading Client App details..."}
      actions={
        <ActionPanel>
          {fullSnippet && <Action.CopyToClipboard title="Copy Full SDK Snippet" content={fullSnippet} />}
          {fullSnippet && <Action.Paste title="Paste SDK Snippet" content={fullSnippet} />}
          {primaryCallCode && <Action.CopyToClipboard title="Copy Call Code" content={primaryCallCode} />}
          <Action.CopyToClipboard title="Copy App ID" content={appId} />
          {detail?.app && (
            <Action.Push
              title="Test Call as Client App"
              icon={Icon.Play}
              target={<CallAsClientAppForm app={detail.app} />}
            />
          )}
          <Action.Push
            title="Add Routes or Origins"
            icon={Icon.Plus}
            target={
              <AddRoutesOriginsForm
                appId={appId}
                onUpdated={() => {
                  void loadDetail();
                  onMutated();
                }}
              />
            }
          />
          {detail?.app && (
            <Action.Push
              title="Update Settings"
              icon={Icon.Gear}
              target={
                <UpdateClientAppForm
                  app={detail.app}
                  onUpdated={() => {
                    void loadDetail();
                    onMutated();
                  }}
                />
              }
            />
          )}
          <Action.OpenInBrowser
            title="Open Client Apps Dashboard"
            url={detail?.dashboard_url || "https://apiclay.com/dashboard/client-apps"}
          />
        </ActionPanel>
      }
    />
  );
}

export default function ManageClientAppsCommand() {
  const prefs = getPreferenceValues<ApiClayPreferences>();
  const [apps, setApps] = useState<ClientAppOut[]>([]);
  const [creditsLeft, setCreditsLeft] = useState<number | undefined>(undefined);
  const [isLoading, setIsLoading] = useState(true);

  const loadApps = useCallback(async () => {
    setIsLoading(true);
    try {
      const client = new ApiClayClient({ apiKey: prefs.apiKey, baseUrl: prefs.baseUrl });
      const res = await client.listAllClientApps();
      setApps(res.apps);
      setCreditsLeft(res.credits_left);
    } catch (err) {
      setApps([]);
      await showToast({
        style: Toast.Style.Failure,
        title: "Failed to Load Client Apps",
        message: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setIsLoading(false);
    }
  }, [prefs.apiKey, prefs.baseUrl]);

  useEffect(() => {
    void loadApps();
  }, [loadApps]);

  async function togglePause(app: ClientAppOut) {
    try {
      const client = new ApiClayClient({ apiKey: prefs.apiKey, baseUrl: prefs.baseUrl });
      await client.updateClientApp({ app_id: app.app_id, paused: !app.paused });
      await showToast({
        style: Toast.Style.Success,
        title: app.paused ? `Resumed ${app.app_id}` : `Paused ${app.app_id}`,
      });
      await loadApps();
    } catch (err) {
      await showToast({
        style: Toast.Style.Failure,
        title: "Failed to Toggle Client App",
        message: err instanceof Error ? err.message : String(err),
      });
    }
  }

  return (
    <List
      isLoading={isLoading}
      searchBarPlaceholder="Filter your ApiClay Client Apps..."
      navigationTitle={creditsLeft !== undefined ? `Client Apps (${creditsLeft} cr left)` : "ApiClay Client Apps"}
      actions={
        <ActionPanel>
          <Action.Push
            title="Create Client App"
            icon={Icon.Plus}
            target={<CreateClientAppForm onCreated={loadApps} />}
          />
          <Action title="Refresh Client Apps" icon={Icon.ArrowClockwise} onAction={loadApps} />
        </ActionPanel>
      }
    >
      <List.EmptyView
        icon={Icon.AppWindow}
        title="No ApiClay Client Apps"
        description="Press Enter to create your first browser or mobile Client App."
        actions={
          <ActionPanel>
            <Action.Push
              title="Create Client App"
              icon={Icon.Plus}
              target={<CreateClientAppForm onCreated={loadApps} />}
            />
          </ActionPanel>
        }
      />
      {apps.map((app) => (
        <List.Item
          key={app.app_id}
          icon={app.paused ? Icon.Pause : Icon.AppWindow}
          title={app.name || app.app_id}
          subtitle={app.app_id}
          accessories={[
            { tag: app.platform },
            {
              tag: {
                value: app.paused ? "Paused" : "Active",
                color: app.paused ? Color.Orange : Color.Green,
              },
            },
          ]}
          actions={
            <ActionPanel>
              <Action.Push
                title="Inspect App & SDK Code"
                icon={Icon.Code}
                target={<ClientAppDetailView appId={app.app_id} onMutated={loadApps} />}
              />
              <Action.Push
                title="Create Client App"
                icon={Icon.Plus}
                target={<CreateClientAppForm onCreated={loadApps} />}
              />
              <Action.Push
                title="Test Call as Client App"
                icon={Icon.Play}
                target={<CallAsClientAppForm app={app} />}
              />
              <Action.Push
                title="Add Routes or Origins"
                icon={Icon.PlusCircle}
                target={<AddRoutesOriginsForm appId={app.app_id} onUpdated={loadApps} />}
              />
              <Action
                title={app.paused ? "Resume Client App" : "Pause Client App"}
                icon={app.paused ? Icon.Play : Icon.Pause}
                onAction={() => togglePause(app)}
              />
              <Action.Push
                title="Update Settings"
                icon={Icon.Gear}
                target={<UpdateClientAppForm app={app} onUpdated={loadApps} />}
              />
              <Action.CopyToClipboard title="Copy App ID" content={app.app_id} />
              <Action title="Refresh Client Apps" icon={Icon.ArrowClockwise} onAction={loadApps} />
            </ActionPanel>
          }
        />
      ))}
    </List>
  );
}
