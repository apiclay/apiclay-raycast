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
import { useCallback, useEffect, useState } from "react";
import {
  ApiClayClient,
  IMPORT_KINDS,
  parseClientAppRoutesText,
  type ApiClayPreferences,
} from "./lib/apiclay";

type SectionFilter = "monitors" | "websets" | "automations";

interface GenericItem {
  id: string;
  name: string;
  status: string;
  subtitle: string;
  raw: Record<string, unknown>;
}

function extractItems(payload: unknown, keys: string[]): Array<Record<string, unknown>> {
  if (Array.isArray(payload)) {
    return payload.filter((x): x is Record<string, unknown> => Boolean(x && typeof x === "object"));
  }
  if (payload && typeof payload === "object") {
    const obj = payload as Record<string, unknown>;
    for (const k of keys) {
      if (Array.isArray(obj[k])) {
        return (obj[k] as unknown[]).filter((x): x is Record<string, unknown> => Boolean(x && typeof x === "object"));
      }
    }
  }
  return [];
}

function CreateMonitorForm({ onCreated }: { onCreated: () => void }) {
  const prefs = getPreferenceValues<ApiClayPreferences>();
  const { pop } = useNavigation();
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(values: {
    name: string;
    route: string;
    intervalSeconds: string;
    webhookUrl: string;
    webhookSecret: string;
  }) {
    const interval = Number.parseInt(values.intervalSeconds, 10);
    const confirmed = await confirmAlert({
      title: `Create Monitor "${values.name}"?`,
      message: `Each scheduled run is billed like a normal ApiClay route call (${values.route} every ${interval}s).`,
      primaryAction: { title: "Create Monitor", style: Alert.ActionStyle.Default },
    });
    if (!confirmed) return;

    setIsSubmitting(true);
    try {
      const route = parseClientAppRoutesText(values.route)[0];
      const client = new ApiClayClient({ apiKey: prefs.apiKey, baseUrl: prefs.baseUrl });
      await client.restCreateMonitor({
        name: values.name,
        target: { vendor: route.vendor, path: route.path, method: route.method },
        schedule: { interval_seconds: interval },
        webhook: { url: values.webhookUrl, secret: values.webhookSecret },
      });
      await showToast({ style: Toast.Style.Success, title: `Created Monitor "${values.name}"` });
      onCreated();
      pop();
    } catch (err) {
      await showToast({
        style: Toast.Style.Failure,
        title: "Create Monitor Failed",
        message: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Form
      isLoading={isSubmitting}
      navigationTitle="Create Monitor"
      actions={
        <ActionPanel>
          <Action.SubmitForm title="Create Monitor" icon={Icon.Plus} onSubmit={handleSubmit} />
        </ActionPanel>
      }
    >
      <Form.TextField id="name" title="Monitor Name" placeholder="Pricing Watch" />
      <Form.TextField id="route" title="Target Route" placeholder="GET weather/forecast" />
      <Form.TextField id="intervalSeconds" title="Interval (Seconds)" defaultValue="3600" info="300 to 604800 seconds" />
      <Form.TextField id="webhookUrl" title="Webhook URL (HTTPS)" placeholder="https://hooks.example.com/apiclay" />
      <Form.PasswordField
        id="webhookSecret"
        title="Webhook Secret"
        placeholder="8 to 256 characters (never shown again)"
      />
    </Form>
  );
}

function ImportSpecForm() {
  const prefs = getPreferenceValues<ApiClayPreferences>();
  const { push } = useNavigation();
  const [isSubmitting, setIsSubmitting] = useState(false);

  async function handleSubmit(values: { kind: string; content: string }) {
    setIsSubmitting(true);
    try {
      const client = new ApiClayClient({ apiKey: prefs.apiKey, baseUrl: prefs.baseUrl });
      const res = await client.restImportSpec({ content: values.content, kind: values.kind });
      const jsonText = JSON.stringify(res.data, null, 2);
      push(
        <Detail
          navigationTitle="Imported Route Drafts"
          markdown={`# Imported Route Drafts (\`POST /v1/import\`)\n\n\`\`\`json\n${jsonText}\n\`\`\``}
          actions={
            <ActionPanel>
              <Action.CopyToClipboard title="Copy Drafts JSON" content={jsonText} />
            </ActionPanel>
          }
        />
      );
    } catch (err) {
      await showToast({
        style: Toast.Style.Failure,
        title: "Import Failed",
        message: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <Form
      isLoading={isSubmitting}
      navigationTitle="Import API Spec"
      actions={
        <ActionPanel>
          <Action.SubmitForm title="Parse into Route Drafts" icon={Icon.Upload} onSubmit={handleSubmit} />
        </ActionPanel>
      }
    >
      <Form.Dropdown id="kind" title="Spec Format" defaultValue="auto">
        {IMPORT_KINDS.map((k) => (
          <Form.Dropdown.Item key={k} value={k} title={k} />
        ))}
      </Form.Dropdown>
      <Form.TextArea
        id="content"
        title="Spec Text"
        placeholder="curl https://api.example.com/v1/items?limit=10"
        info="Free read-only parse of cURL, OpenAPI/Swagger, Postman, HAR, or Chrome Recorder text."
      />
    </Form>
  );
}

export default function ManageMonitorsCommand() {
  const prefs = getPreferenceValues<ApiClayPreferences>();
  const { push } = useNavigation();
  const [section, setSection] = useState<SectionFilter>("monitors");
  const [items, setItems] = useState<GenericItem[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const loadSection = useCallback(async () => {
    setIsLoading(true);
    try {
      const client = new ApiClayClient({ apiKey: prefs.apiKey, baseUrl: prefs.baseUrl });
      if (section === "monitors") {
        const res = await client.restListMonitors();
        const rows = extractItems(res.data, ["monitors", "items", "data"]);
        setItems(
          rows.map((r, idx) => ({
            id: String(r.id ?? r.monitor_id ?? r._id ?? idx),
            name: String(r.name ?? r.id ?? "Monitor"),
            status: r.active === false ? "Paused" : "Active",
            subtitle: String(r.id ?? r.monitor_id ?? ""),
            raw: r,
          }))
        );
      } else if (section === "websets") {
        const res = await client.restListWebsets();
        const rows = extractItems(res.data, ["websets", "items", "data"]);
        setItems(
          rows.map((r, idx) => ({
            id: String(r.id ?? r.webset_id ?? r._id ?? idx),
            name: String(r.name ?? r.id ?? "Webset"),
            status: String(r.status ?? "unknown"),
            subtitle: String(r.id ?? r.webset_id ?? ""),
            raw: r,
          }))
        );
      } else {
        const res = await client.restListAutomations();
        const rows = extractItems(res.data, ["automations", "items", "data"]);
        setItems(
          rows.map((r, idx) => ({
            id: String(r.id ?? r.automation_id ?? r._id ?? idx),
            name: String(r.name ?? r.id ?? "Automation"),
            status: r.active === false ? "Paused" : "Active",
            subtitle: String(r.id ?? r.automation_id ?? ""),
            raw: r,
          }))
        );
      }
    } catch (err) {
      setItems([]);
      await showToast({
        style: Toast.Style.Failure,
        title: `Failed to Load ${section}`,
        message: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setIsLoading(false);
    }
  }, [prefs.apiKey, prefs.baseUrl, section]);

  useEffect(() => {
    void loadSection();
  }, [loadSection]);

  async function runMonitorNow(id: string) {
    const confirmed = await confirmAlert({
      title: `Run Monitor ${id} Now?`,
      message: "Executes an immediate billed run via POST /v1/monitors/<id>/run.",
      primaryAction: { title: "Run Now", style: Alert.ActionStyle.Default },
    });
    if (!confirmed) return;
    try {
      const client = new ApiClayClient({ apiKey: prefs.apiKey, baseUrl: prefs.baseUrl });
      const res = await client.restRunMonitor(id);
      const jsonText = JSON.stringify(res.data, null, 2);
      push(
        <Detail
          navigationTitle={`Monitor Run (${id})`}
          markdown={`# Monitor Run Result\n\n\`\`\`json\n${jsonText}\n\`\`\``}
          actions={
            <ActionPanel>
              <Action.CopyToClipboard title="Copy JSON" content={jsonText} />
            </ActionPanel>
          }
        />
      );
    } catch (err) {
      await showToast({
        style: Toast.Style.Failure,
        title: "Monitor Run Failed",
        message: err instanceof Error ? err.message : String(err),
      });
    }
  }

  async function inspectDeliveries(id: string) {
    try {
      const client = new ApiClayClient({ apiKey: prefs.apiKey, baseUrl: prefs.baseUrl });
      const res = await client.restListMonitorDeliveries(id);
      const jsonText = JSON.stringify(res.data, null, 2);
      push(
        <Detail
          navigationTitle={`Deliveries (${id})`}
          markdown={`# Monitor Deliveries (\`${id}\`)\n\n\`\`\`json\n${jsonText}\n\`\`\``}
          actions={
            <ActionPanel>
              <Action.CopyToClipboard title="Copy JSON" content={jsonText} />
            </ActionPanel>
          }
        />
      );
    } catch (err) {
      await showToast({
        style: Toast.Style.Failure,
        title: "Failed to Load Deliveries",
        message: err instanceof Error ? err.message : String(err),
      });
    }
  }

  async function deleteMonitor(id: string) {
    const confirmed = await confirmAlert({
      title: `Delete Monitor ${id}?`,
      message: "Deletes this monitor and its delivery log permanently.",
      primaryAction: { title: "Delete", style: Alert.ActionStyle.Destructive },
    });
    if (!confirmed) return;
    try {
      const client = new ApiClayClient({ apiKey: prefs.apiKey, baseUrl: prefs.baseUrl });
      await client.restDeleteMonitor(id);
      await showToast({ style: Toast.Style.Success, title: `Deleted Monitor ${id}` });
      await loadSection();
    } catch (err) {
      await showToast({
        style: Toast.Style.Failure,
        title: "Delete Failed",
        message: err instanceof Error ? err.message : String(err),
      });
    }
  }

  return (
    <List
      isLoading={isLoading}
      searchBarPlaceholder={`Filter ApiClay ${section}...`}
      searchBarAccessory={
        <List.Dropdown
          tooltip="Select Resource"
          value={section}
          onChange={(v) => setSection(v as SectionFilter)}
        >
          <List.Dropdown.Item title="Monitors (/v1/monitors)" value="monitors" />
          <List.Dropdown.Item title="Websets (/v1/websets)" value="websets" />
          <List.Dropdown.Item title="Automations (/v1/automations)" value="automations" />
        </List.Dropdown>
      }
      actions={
        <ActionPanel>
          <Action.Push title="Create Monitor" icon={Icon.Plus} target={<CreateMonitorForm onCreated={loadSection} />} />
          <Action.Push title="Import API Spec" icon={Icon.Upload} target={<ImportSpecForm />} />
          <Action title="Refresh" icon={Icon.ArrowClockwise} onAction={loadSection} />
        </ActionPanel>
      }
    >
      <List.EmptyView
        icon={Icon.Clock}
        title={`No ApiClay ${section} Found`}
        description="Press Enter to create a monitor or import an API spec."
        actions={
          <ActionPanel>
            <Action.Push title="Create Monitor" icon={Icon.Plus} target={<CreateMonitorForm onCreated={loadSection} />} />
            <Action.Push title="Import API Spec" icon={Icon.Upload} target={<ImportSpecForm />} />
          </ActionPanel>
        }
      />
      {items.map((item) => {
        const jsonText = JSON.stringify(item.raw, null, 2);
        return (
          <List.Item
            key={item.id}
            icon={section === "monitors" ? Icon.Clock : section === "websets" ? Icon.List : Icon.Bolt}
            title={item.name}
            subtitle={item.subtitle}
            accessories={[
              {
                tag: {
                  value: item.status,
                  color: item.status.toLowerCase() === "paused" ? Color.Orange : Color.Green,
                },
              },
            ]}
            actions={
              <ActionPanel>
                <Action.Push
                  title="Inspect JSON"
                  icon={Icon.Eye}
                  target={
                    <Detail
                      navigationTitle={item.name}
                      markdown={`# ${item.name}\n\n\`\`\`json\n${jsonText}\n\`\`\``}
                      actions={
                        <ActionPanel>
                          <Action.CopyToClipboard title="Copy JSON" content={jsonText} />
                        </ActionPanel>
                      }
                    />
                  }
                />
                {section === "monitors" && (
                  <>
                    <Action title="Run Monitor Now" icon={Icon.Play} onAction={() => runMonitorNow(item.id)} />
                    <Action title="View Deliveries" icon={Icon.Envelope} onAction={() => inspectDeliveries(item.id)} />
                    <Action
                      title="Delete Monitor"
                      icon={Icon.Trash}
                      style={Action.Style.Destructive}
                      onAction={() => deleteMonitor(item.id)}
                    />
                  </>
                )}
                <Action.Push title="Create Monitor" icon={Icon.Plus} target={<CreateMonitorForm onCreated={loadSection} />} />
                <Action.Push title="Import API Spec" icon={Icon.Upload} target={<ImportSpecForm />} />
                <Action.CopyToClipboard title="Copy ID" content={item.id} />
                <Action title="Refresh" icon={Icon.ArrowClockwise} onAction={loadSection} />
              </ActionPanel>
            }
          />
        );
      })}
    </List>
  );
}
