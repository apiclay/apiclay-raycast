# How to Get Your ApiClay API Key

1. Sign in to [ApiClay](https://apiclay.com) and open [Dashboard > API Keys](https://apiclay.com/dashboard/keys).
2. Click **Create API Key** to generate a personal buyer API key (`apiclay_...`).
3. Paste the key into the **ApiClay API Key** password preference in Raycast.

Your API key is stored encrypted in the OS keychain by Raycast and is only sent to `https://api.apiclay.com` (or your configured HTTPS gateway URL).

## Optional: Public Client App ID

If you want prefilled frontend `@apiclay/web` snippets, create a public Client App ID (`app_...`) at [Dashboard > Client Apps](https://apiclay.com/dashboard/client-apps) or using the **Manage Client Apps** command. Never paste a secret `apiclay_*` key into the public Client App ID field.
