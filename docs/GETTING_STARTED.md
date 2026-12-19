# Your first Synqra scan

Create a fictional security requirement in Confluence and a Jira task that disagrees with it. After the first scan, you should see **two resources compared and three open rule findings**. You can complete this exercise without enabling AI, posting a comment or changing any real work.

**Already have a page and issue?** [Find the page ID](#find-the-confluence-page-id), [find the issue key](#find-the-jira-issue-key), then [run the scan](#3-run-the-scan).

## Before you start

- In Jira, open **Apps → Synqra → Overview**, select **Live** and check **Current workspace**. If the app is missing, ask your site admin to install it and connect Confluence, or follow the [developer installation steps](../README.md#deploy-to-a-development-site).
- Use the same site for both products. For example, if the badge shows `example.atlassian.net`, both source URLs should start with `https://example.atlassian.net/`. Signing in with the same account on two different sites does not make their data interchangeable.
- Choose a test space where you can create and edit content. To scan existing content, you only need access to read both sources. Grant Synqra access if prompted.
- Keep Synqra open in one tab. Use the Atlassian app switcher in the top left to open Confluence and Jira in other tabs. Click the workspace domain in Synqra if you need to reopen that site.

Atlassian assigns both identifiers when you create the content. **You don't have to generate an ID, create an API key or install the Forge CLI to use an installed app.** All IDs and keys below are examples.

## 1. Create a Confluence reference

1. In **Confluence**, select **Spaces** and open a space you can edit. Your personal space is fine for a private test.
2. Click **Create** and choose **Page** or **Live Doc**. If Confluence has already opened a blank live doc, use that document.
3. Enter **Synqra Security Requirements** as the title.
4. Click in the document body below the title and paste the following as ordinary text. Keep each field on its own line. If you see a prompt to ask Rovo, click in the document body and paste directly.

```text
Session timeout: 30 minutes
Maximum login attempts: 5
Password minimum length: 12 characters

Users must verify their email address before accessing the dashboard.

Two-factor authentication is mandatory for all administrators.

Guest users are prohibited from exporting customer data.
```

5. For a **Page**, click **Publish** and open the published page. For a **Live Doc**, wait until **Saved** appears. Check that the body text is visible. If you're viewing version history, return to the current document using the back arrow beside the title.

See [Atlassian's guide to pages and live docs](https://support.atlassian.com/confluence-cloud/docs/create-edit-and-publish-a-page/) for help creating content.

### Find the Confluence page ID

Copy the full address from your browser's address bar while viewing the document. Here is a sample address.

```text
https://example.atlassian.net/wiki/spaces/ENG/pages/123456/Synqra+Security+Requirements
```

The digits immediately after `/pages/` are the **page ID**. Here the ID is `123456`. You can paste either the full address or just the digits into Synqra. In an older link such as `https://example.atlassian.net/wiki/pages/viewpage.action?pageId=123456`, use the value of `pageId`.

The space key `ENG` and the page title are different from the page ID. If **Share** gives you a shortened link, open it first and copy the expanded page address. Avoid editor, history and space home URLs.

## 2. Create a Jira task

1. Open **Jira** on the same site. Choose a space where you can create tasks. Some Jira screens use the term **project**.
2. If this is your first space, open **Spaces → Create space** or use the **+** next to Spaces. Choose **Kanban**, follow the setup prompts and name it **Synqra Testing**. Accept the suggested space key or choose an available one. If you lack permission, ask an admin for a test space.
3. Click **+ Create** in the top bar. Confirm the selected **Space** and choose **Task** as the work type.
4. Enter **Implement authentication and access control** in **Summary**.
5. Paste the following fictional test data into **Description**. These differences are intentional. Keep the text in the description so Synqra can read it.

```text
Session timeout: 60 minutes
Maximum login attempts: 10
Password minimum length: 8 characters

Users can access the dashboard without verifying their email address.

Two-factor authentication is optional for administrators.

Guest users are allowed to export customer data.
```

6. Fill in any required fields, click **Create** and open the new task from the confirmation message. If it disappears, look under **Recent** or search for the summary. If Description was hidden in the creation form, open the issue, add the text under **Description** and click **Save**.

Atlassian also documents [creating a space](https://support.atlassian.com/jira-software-cloud/docs/create-a-new-project/) and [creating a work item](https://support.atlassian.com/jira-software-cloud/docs/create-a-work-item-and-a-subtask).

### Find the Jira issue key

Look for a label like **ENG-42** above the issue title, beside the task in the list, or at the end of its direct link.

```text
https://example.atlassian.net/browse/ENG-42
```

Here `ENG` is the space key and `42` is the number Jira assigned. Copy the **entire** `ENG-42` into Synqra. The Jira input expects the key, so leave out the URL, board ID and task title. Your key can differ even if you used the same task title.

## 3. Run the scan

1. Return to **Jira → Apps → Synqra → Overview** and confirm **Live** is active.
2. Check **Current workspace** against both addresses. Replace the example values below with your own.

   | Synqra field | Example input |
   | --- | --- |
   | **Confluence page URL or ID** | `123456` |
   | **Jira issue keys** | `ENG-42` |

3. Click **Run scan**. Confirm the reference title, **1 issue read** and **0 unavailable**. If the screen shows an error and an older scan, correct the inputs before interpreting the results.
4. Under **Detected conflicts**, select a finding. Compare the two quotes in **Evidence review**. This example should yield the following three rule findings.

   | Field | Confluence | Jira |
   | --- | --- | --- |
   | Session timeout | 30 minutes | 60 minutes |
   | Maximum login attempts | 5 | 10 |
   | Password minimum length | 12 characters | 8 characters |

### Compare multiple issues or find links automatically

Enter up to eight keys separated by commas, for example `ENG-42, ENG-43`. Manual entry works even if the page has no Jira links.

To try discovery, paste the full same-site Jira issue address ending in `/browse/ENG-42` on a new line in Confluence. Keep it as a clickable link or Smart Link, then publish the update or let the live doc save. In Synqra, enter the page URL or ID, select **Find linked issues**, review the suggested keys and click **Run scan**. Plain text mentions and links to other sites are ignored.

## 4. Try AI analysis and Rovo (optional)

After a live scan, open **Assistant**. These are separate actions.

- **AI conflict analysis** — Select the issue. If you are authorized to share the two sources with Atlassian-hosted AI and accept possible usage charges, tick the checkbox and click **Analyze requirements**. Expand a finding to inspect its quotes. In this exercise, look for disagreements about email verification, administrator two-factor authentication and guest exports. AI results can vary. The model can return up to six findings, including the three numeric differences.
- **Chat with Rovo** — Select the issue in this panel and click **Ask Synqra AI**. On a Rovo-enabled site, this opens a new chat with the page ID and issue key. The Synqra agent checks structured fields using your permissions. You can still use the rule scan if Rovo is unavailable.

Return to **Overview** to see additional AI findings. When both quotes match the same issue's rule evidence exactly, Synqra excludes that AI finding from the additional count. Three rule findings and six AI findings can therefore represent six distinct disagreements. AI findings are read-only and require human review.

## 5. Review and rescan

1. In **Conflicts**, select **Session timeout**. Use **Open reference** and **Open issue** to verify the sources and confirm which requirement should apply.
2. To track the finding, open **Saved**, choose the issue and field under **Finding to save**, and click **Save for follow-up**.
3. To leave a comment, go to **Conflicts**. Under **Evidence review**, expand **Preview review comment**. In Live mode, **Request review** posts the quoted evidence to Jira. Only confirm sharing if everyone who can read the Jira issue may see the Confluence content. If you post, verify the comment under **Activity → Comments** in Jira. You can skip this step entirely.
4. In the fictional Jira task, edit **Description**, change only `Session timeout: 60 minutes` to `Session timeout: 30 minutes` and click **Save**. Check that Jira no longer shows **Unsaved changes**.
5. Return to Synqra and run the same scan again. Expect **two** rule findings for login attempts and password length. A new scan clears the prior scan's AI results and review selections. If you saved the timeout finding, use **Saved → Refresh saved findings** to check it again.

A review request or dismissal does not edit the issue. **Not detected** can also mean the field was removed or reformatted. Verify the source before treating a requirement as resolved.

## Troubleshooting

| What you see | What to check |
| --- | --- |
| Synqra is missing or Live is unavailable | Open the installed app from Jira on the correct site. The local Vite preview supports Demo only. Ask the admin to confirm Jira installation and Confluence access. |
| Page missing, inaccessible or HTTP 404 | Open the page yourself on the site shown in **Current workspace**. Copy its current URL. If it belongs to another site, open Synqra there or recreate both test items on this site and use their new identifiers. |
| Issue unavailable | Open the task on this site, check your access and copy its full key. An issue marked unavailable was skipped. |
| No links found | Type the issue key manually or add a clickable Jira issue link to the Confluence body. |
| Fewer findings than expected | Check both saved bodies. Use one label per line, include units, and avoid duplicate labels. The rule scan skips free-form sentences. |
| AI unavailable or no additional AI findings | Check the selected issue, consent and any error in **Assistant**. Zero additional findings can mean all verified quotes already appear in the rule scan. |
| Unsure whether a review posted | Check the issue's comments before retrying. Synqra limits duplicate review requests. |

[Return to the README](../README.md) · [Data and permissions](DATA_AND_ACCESS.md) · [Multi-issue recording example](DEMO.md)
