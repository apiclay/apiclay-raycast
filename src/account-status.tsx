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
import { useCallback, useEffect, useRef, useState } from "react";
import { ApiClayClient, formatUnixTimestampsDeep, normalizeStartDate, type ApiClayPreferences } from "./lib/apiclay";

type ViewTab = "account" | "pricing";

function pickScalar(obj: Record<string, unknown> | null, keys: string[]): string | undefined {
  if (!obj) return undefined;
  for (const key of keys) {
    const val = obj[key];
    if (typeof val === "string" || typeof val === "number" || typeof val === "boolean") {
      return String(val);
    }
  }
  return undefined;
}

function StartDateForm({ currentStartDate, onSave }: { currentStartDate: string; onSave: (value: string) => void }) {
  const { pop } = useNavigation();
  return (
    <Form
      navigationTitle="Set Analytics Start Date"
      actions={
        <ActionPanel>
          <Action.SubmitForm
            title="Apply Start Date"
            icon={Icon.Calendar}
            onSubmit={(values: { startDate: string }) => {
              onSave(normalizeStartDate(values.startDate || ""));
              pop();
            }}
          />
        </ActionPanel>
      }
    >
      <Form.TextField
        id="startDate"
        title="Start Date (YYYY-MM-DD)"
        defaultValue={currentStartDate}
        placeholder="2026-04-01"
        info="Leave blank to show the most recent analytics window."
      />
    </Form>
  );
}

export default function AccountStatusCommand() {
  const prefs = getPreferenceValues<ApiClayPreferences>();
  const [tab, setTab] = useState<ViewTab>("account");
  const [days, setDays] = useState<number>(7);
  const [startDate, setStartDate] = useState<string>("");
  const [country, setCountry] = useState<string>("");
  const [accountData, setAccountData] = useState<Record<string, unknown> | null>(null);
  const [pricingData, setPricingData] = useState<Record<string, unknown> | null>(null);
  const [isLoadingAccount, setIsLoadingAccount] = useState(true);
  const [isLoadingPricing, setIsLoadingPricing] = useState(true);
  const mountedRef = useRef(true);
  const accountSeqRef = useRef(0);
  const pricingSeqRef = useRef(0);

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      accountSeqRef.current += 1;
      pricingSeqRef.current += 1;
    };
  }, []);

  const loadAccount = useCallback(async () => {
    const seq = ++accountSeqRef.current;
    setIsLoadingAccount(true);
    try {
      const client = new ApiClayClient({ apiKey: prefs.apiKey, baseUrl: prefs.baseUrl });
      const acct = await client.getAccountStatus({
        include_analytics: true,
        days,
        start_date: startDate || undefined,
      });
      if (!mountedRef.current || seq !== accountSeqRef.current) return;
      setAccountData(formatUnixTimestampsDeep(acct.data));
    } catch (err) {
      if (!mountedRef.current || seq !== accountSeqRef.current) return;
      await showToast({
        style: Toast.Style.Failure,
        title: "Failed to Load Account Status",
        message: err instanceof Error ? err.message : String(err),
      });
    } finally {
      if (mountedRef.current && seq === accountSeqRef.current) {
        setIsLoadingAccount(false);
      }
    }
  }, [prefs.apiKey, prefs.baseUrl, days, startDate]);

  const loadPricing = useCallback(async () => {
    const seq = ++pricingSeqRef.current;
    setIsLoadingPricing(true);
    try {
      const client = new ApiClayClient({ apiKey: prefs.apiKey, baseUrl: prefs.baseUrl });
      const pricing = await client.getPricingCatalog(country ? { country } : {});
      if (!mountedRef.current || seq !== pricingSeqRef.current) return;
      setPricingData(formatUnixTimestampsDeep(pricing.data));
    } catch (err) {
      if (!mountedRef.current || seq !== pricingSeqRef.current) return;
      await showToast({
        style: Toast.Style.Failure,
        title: "Failed to Load Pricing Catalog",
        message: err instanceof Error ? err.message : String(err),
      });
    } finally {
      if (mountedRef.current && seq === pricingSeqRef.current) {
        setIsLoadingPricing(false);
      }
    }
  }, [prefs.apiKey, prefs.baseUrl, country]);

  useEffect(() => {
    void loadAccount();
    return () => {
      accountSeqRef.current += 1;
    };
  }, [loadAccount]);

  useEffect(() => {
    void loadPricing();
    return () => {
      pricingSeqRef.current += 1;
    };
  }, [loadPricing]);

  const isLoading = tab === "account" ? isLoadingAccount : isLoadingPricing;
  const activeData = tab === "account" ? accountData : pricingData;
  const activeJson = JSON.stringify(activeData, null, 2);
  const heading =
    tab === "account"
      ? `# Account Status (${days}-Day Window${startDate ? `, from ${startDate}` : ""})`
      : `# Pricing & Proxy Catalog${country ? ` (${country})` : ""}`;
  const markdown = isLoading
    ? tab === "account"
      ? "Loading account status..."
      : "Loading pricing catalog..."
    : `${heading}\n\n\`\`\`json\n${activeJson}\n\`\`\``;

  const balanceText = pickScalar(accountData, ["credits_balance", "balance", "credits_left", "credits"]);
  const timezoneText = pickScalar(accountData, ["timezone", "tz"]);
  const firstActivity = pickScalar(accountData, ["first_activity_at"]);
  const renderFee = pickScalar(pricingData, ["browser_render_fee"]);
  const captchaFee = pickScalar(pricingData, ["captcha_fee"]);
  const minCost = pickScalar(pricingData, ["min_cost_per_request"]);

  return (
    <Detail
      isLoading={isLoading}
      navigationTitle={tab === "account" ? "Account Status" : "Pricing Catalog"}
      markdown={markdown}
      metadata={
        !isLoading && activeData ? (
          tab === "account" ? (
            <Detail.Metadata>
              {balanceText && <Detail.Metadata.Label title="Credits Balance" text={balanceText} />}
              {timezoneText && <Detail.Metadata.Label title="Timezone" text={timezoneText} />}
              <Detail.Metadata.Label title="Analytics Window" text={`${days} day${days === 1 ? "" : "s"}`} />
              {startDate && <Detail.Metadata.Label title="Start Date" text={startDate} />}
              {firstActivity && <Detail.Metadata.Label title="First Activity" text={firstActivity} />}
              <Detail.Metadata.Link
                title="Dashboard"
                target="https://apiclay.com/dashboard"
                text="apiclay.com/dashboard"
              />
            </Detail.Metadata>
          ) : (
            <Detail.Metadata>
              <Detail.Metadata.Label title="Country Filter" text={country || "All"} />
              {renderFee && <Detail.Metadata.Label title="Browser Render Fee" text={renderFee} />}
              {captchaFee && <Detail.Metadata.Label title="CAPTCHA Fee" text={captchaFee} />}
              {minCost && <Detail.Metadata.Label title="Min Cost / Request" text={minCost} />}
            </Detail.Metadata>
          )
        ) : undefined
      }
      actions={
        <ActionPanel>
          <Action
            title={tab === "account" ? "Show Pricing Catalog" : "Show Account Status"}
            icon={tab === "account" ? Icon.Tag : Icon.Person}
            onAction={() => setTab(tab === "account" ? "pricing" : "account")}
          />
          {tab === "account" ? (
            <>
              <ActionPanel.Submenu title="Analytics Window (Days)" icon={Icon.Calendar}>
                {[1, 2, 3, 4, 5, 6, 7].map((d) => (
                  <Action key={d} title={`Last ${d} Day${d === 1 ? "" : "s"}`} onAction={() => setDays(d)} />
                ))}
              </ActionPanel.Submenu>
              <Action.Push
                title="Set Start Date..."
                icon={Icon.Calendar}
                target={<StartDateForm currentStartDate={startDate} onSave={setStartDate} />}
              />
              {startDate && (
                <Action title="Clear Start Date" icon={Icon.XMarkCircle} onAction={() => setStartDate("")} />
              )}
            </>
          ) : (
            <ActionPanel.Submenu title="Filter Pricing by Country" icon={Icon.Globe}>
              {["", "US", "GB", "DE", "CA", "SG"].map((code) => (
                <Action key={code || "all"} title={code || "All Countries"} onAction={() => setCountry(code)} />
              ))}
            </ActionPanel.Submenu>
          )}
          <Action.CopyToClipboard title="Copy JSON" content={activeJson} />
          <Action
            title="Refresh"
            icon={Icon.ArrowClockwise}
            onAction={() => (tab === "account" ? loadAccount() : loadPricing())}
          />
          <Action.OpenInBrowser title="Open Dashboard" url="https://apiclay.com/dashboard" />
        </ActionPanel>
      }
    />
  );
}
