# Synqra

Synqra compares a Confluence page with up to eight Jira issues. If the page says a session expires after **30 minutes** and a Jira task says **60 minutes**, Synqra shows both quotes so the team can decide which requirement to follow.

**[Start here — create a Confluence page and Jira task, find their IDs, and run your first scan](docs/GETTING_STARTED.md)**

## Choose how to start

| Your situation | What to do |
| --- | --- |
| Synqra is installed in Jira | Open **Jira → Apps → Synqra**. Select **Demo** for sample data or **Live** for your own workspace. |
| You have no test data yet | Follow the [first scan guide](docs/GETTING_STARTED.md). It includes two examples you can paste and the results to expect. |
| You want to try the UI without an Atlassian account | [Run Demo locally](#run-demo-locally). |
| You are installing from source | [Deploy to a development site](#deploy-to-a-development-site) with Jira and Confluence. |

## Run a live scan

1. Open **Jira → Apps → Synqra → Overview** and choose **Live**. Grant access if prompted.
2. Check **Current workspace**. Your Confluence page and Jira issues must belong to that site. Click the domain to open the site in another tab.
3. In **Confluence page URL or ID**, paste the full page address from your browser or the digits immediately after `/pages/`.
4. In **Jira issue keys**, enter one to eight work item keys, separated by commas. Alternatively, select **Find linked issues** if your Confluence page contains Jira links. Check the suggested keys.
5. Click **Run scan**, confirm the page title and number of issues read, then select a finding to compare the evidence.

For example, these addresses on a fictional site give the following inputs. Use values from your own workspace.

| Browser address | Synqra input |
| --- | --- |
| `https://example.atlassian.net/wiki/spaces/ENG/pages/123456/Security` | `123456` or the full URL |
| `https://example.atlassian.net/browse/ENG-42` | `ENG-42` |

**You do not need an API token to run a scan.** Synqra reads the page body and Jira descriptions using your Atlassian permissions. The initial scan does not call AI or change either source.

## Where to go after a scan

| Tab | What you can do |
| --- | --- |
| **Overview** | Run comparisons, review rule findings and see additional AI findings after analysis. Exact matches to rule evidence are excluded from the additional count. |
| **Conflicts** | Filter structured findings, compare quotes, preview a Jira review comment or dismiss a finding for this scan. |
| **Context** | Explore the selected page and issues, including unavailable issues. The map shows the selected comparisons and rule findings. |
| **Saved** | Select **Finding to save → Save for follow-up**. Use **Refresh saved findings** to check the current sources again. |
| **Assistant** | Use **Analyze requirements** for optional language analysis or **Ask Synqra AI** to open a read-only Rovo chat about structured findings. |
| **Activity** | View current review actions and recent personal scan and review summaries in Live mode. |

**Request review** posts a real Jira comment in Live mode. Preview the comment and confirm that everyone who can see the issue may read the quoted Confluence text. Synqra leaves the issue description unchanged. See [review and rescan](docs/GETTING_STARTED.md#5-review-and-rescan).

## What the scanner recognizes

Put each field on a separate line in both documents. Use the same label once per document. These examples show all seven supported fields.

```text
Session timeout: 30 minutes
Maximum login attempts: 5
Password minimum length: 12 characters
Authentication method: SSO
API version: v2
Release date: 2026-12-10
Maximum slippage: 0.5%
```

Synqra treats equivalent durations such as `30 minutes` and `1800 seconds` as equal. It skips missing or repeated fields and unsupported formats. A clean scan only covers the fields and sources Synqra could compare. Confirm that the selected reference is current and approved before acting.

For natural-language requirements, see [AI analysis and Rovo](docs/GETTING_STARTED.md#4-try-ai-analysis-and-rovo-optional). For access, storage, update events and duplicate review protection, see [how Synqra handles data](docs/DATA_AND_ACCESS.md).

## Run Demo locally

Use Node.js 22.13+ and npm. From a terminal, run the following commands. Skip the clone step if you already have the repository.

```sh
git clone https://github.com/favoursui/synqra.git
cd synqra
npm ci
npm test
npm run dev
```

Open the URL Vite prints and keep **Demo** selected. The supplied trading example has three sample Jira issues and four rule findings. Select a conflict to explore the evidence and simulate a review. Demo writes nothing to Jira and makes no AI calls. Live comparisons require the installed Forge app inside Jira.

## Deploy to a development site

These steps are for developers installing a copy from source. If Synqra is already available under **Jira → Apps**, go directly to the [first scan guide](docs/GETTING_STARTED.md).

1. Use an [Atlassian developer site](https://go.atlassian.com/cloud-dev) with Jira and Confluence on the same domain. Sign in as a user who can install apps. Follow the [Forge setup guide](https://developer.atlassian.com/platform/forge/getting-started/) for CLI authentication.
2. From the repository root, install dependencies and sign in. Keep credentials out of Git.

   ```sh
   npm ci
   npm install -g @forge/cli@latest
   forge login
   ```

3. On a fresh checkout, copy the tracked template to the local Forge manifest. Skip this command if your registered manifest is already present.

   ```sh
   cp -n manifest.example.yml manifest.yml
   ```

   For a **new, unregistered app only**, run `forge register Synqra`. For an existing app, restore its registered `app.id` in the local manifest. Git ignores `manifest.yml`. Commit shared module and permission changes in `manifest.example.yml`, keep the registration placeholder there, and mirror those changes in your local file before deploying.
4. Build, check and deploy the development version.

   ```sh
   npm test
   npm run build
   forge lint
   forge deploy --environment development
   ```

5. Replace `YOUR-SITE.atlassian.net` with your hostname. Install Jira first, then connect Confluence to the same app on the same site. Review the requested permissions. For an existing installation that needs new permissions, add `--upgrade` to the applicable install command.

   ```sh
   forge install --environment development --site YOUR-SITE.atlassian.net --product jira
   forge install --environment development --site YOUR-SITE.atlassian.net --product confluence
   forge install list
   ```

6. Verify both products are connected in development, reload Jira and open **Apps → Synqra**. Follow the [first scan guide](docs/GETTING_STARTED.md) using that site's own data.

See Atlassian's [multi-app installation guide](https://developer.atlassian.com/platform/forge/build-an-app-compatible-with-confluence-and-jira/) and the [release checklist](docs/RELEASE_CHECKLIST.md) for setup and deployment checks. `npm run verify:forge` runs local release checks with a registered manifest. `npm run deploy:dev` also deploys to development.

## Repository guide

| Path | Purpose |
| --- | --- |
| `web/src/` | React dashboard, scan inputs and Forge bridge calls. Vite writes the build to `web/dist/`. |
| `shared/engine.ts` and `shared/workflow.ts` | Document text extraction, field comparisons, batch results and review checks. |
| `shared/discovery.ts` | Discovery of Jira links in Confluence documents. |
| `src/index.ts` | Forge resolvers, current-user source reads and confirmed review comments. |
| `src/semantic.ts` and `shared/semantic.mjs` | Model requests and source quote verification. |
| `tests/` | Automated tests run by `npm test`. |

Use a feature branch and pull request for contributions. Include the changes, test results and known limitations. The repository owner reviews and merges changes.

[Recording guide](docs/DEMO.md) · [Release checklist](docs/RELEASE_CHECKLIST.md) · [Dependency security](docs/DEPENDENCY_SECURITY.md) · [Devpost draft](docs/DEVPOST_DRAFT.md)
