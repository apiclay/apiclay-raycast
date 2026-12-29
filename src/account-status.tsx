import {
  Action,
  ActionPanel,
  Detail,
  Icon,
  Toast,
  getPreferenceValues,
  showToast,
} from "@raycast/api";
import { useCallback, useEffect, useState } from "react";
import { ApiClayClient, type ApiClayPreferences } from "./lib/apiclay";

type ViewTab = "account" | "pricing";

export default function AccountStatusCommand() {
  const prefs = getPreferenceValues<ApiClayPreferences>();
  const [tab, setTab] = useState<ViewTab>("account");
  const [accountData, setAccountData] = useState<Record<string, unknown> | null>(null);
  const [pricingData, setPricingData] = useState<Record<string, unknown> | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      const client = new ApiClayClient({ apiKey: prefs.apiKey, baseUrl: prefs.baseUrl });
      const [acct, pricing] = await Promise.all([
        client.getAccountStatus({ include_analytics: true }),
        client.getPricingCatalog(),
      ]);
      setAccountData(acct.data);
      setPricingData(pricing.data);
    } catch (err) {
      await showToast({
        style: Toast.Style.Failure,
        title: "Failed to Load Account Data",
        message: err instanceof Error ? err.message : String(err),
      });
    } finally {
      setIsLoading(false);
    }
  }, [prefs.apiKey, prefs.baseUrl]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const activeJson = JSON.stringify(tab === "account" ? accountData : pricingData, null, 2);
  const heading =
    tab === "account"
      ? "# ApiClay Account Status (`GET /v1/account/status`)"
      : "# ApiClay Pricing & Proxy Catalog (`GET /v1/pricing/catalog`)";
  const markdown = isLoading
    ? "Loading ApiClay account status and pricing catalog..."
    : `${heading}\n\n\`\`\`json\n${activeJson}\n\`\`\``;

  return (
    <Detail
      isLoading={isLoading}
      navigationTitle={tab === "account" ? "Account Status" : "Pricing Catalog"}
      markdown={markdown}
      actions={
        <ActionPanel>
          <Action
            title={tab === "account" ? "Show Pricing Catalog" : "Show Account Status"}
            icon={tab === "account" ? Icon.Tag : Icon.Person}
            onAction={() => setTab(tab === "account" ? "pricing" : "account")}
          />
          <Action.CopyToClipboard title="Copy JSON" content={activeJson} />
          <Action title="Refresh" icon={Icon.ArrowClockwise} onAction={loadData} />
          <Action.OpenInBrowser title="Open ApiClay Dashboard" url="https://apiclay.com/dashboard" />
        </ActionPanel>
      }
    />
  );
}
