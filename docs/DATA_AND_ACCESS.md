# How Synqra handles data

[First scan guide](GETTING_STARTED.md) · [README](../README.md)

## Access and scans

Live comparisons read the Confluence page body and Jira issue descriptions using the signed-in user's permissions. The user chooses the reference and determines whether it is approved. Synqra reads up to eight issues in batches of three. The context map shows the selected comparisons, including unavailable issues. Rerun the scan to refresh the snapshot.

**Find linked issues** inspects link marks and Smart Links in the page, checks their origins against Jira site metadata and suggests up to eight unique keys. Synqra does not fetch arbitrary linked URLs. A link alone does not establish access, approval or a dependency.

Demo mode uses fictional data and simulates review actions. The browser stores the theme preference locally when storage is available. Scan results, AI suggestions, dismissals and current review selections are held in memory and reset with a new scan or mode switch.

## What persists

| Record | Contents and lifetime |
| --- | --- |
| Personal activity | Live scan and successful review summaries in Forge KVS, scoped to the account and installation. Activity shows up to 20 recent entries. Records expire after 30 days. History excludes source IDs, titles, evidence and comment text. |
| Saved finding | Page ID, issue key, supported field and save time, scoped to the account and installation. Saving again renews the 30-day expiry. The bookmark contains no quotes, document bodies, field values or titles. |
| Update monitoring | Hashed resource identifiers and registration or event receipt timestamps. Registrations and receipts expire after 30 days. The handler does not store event bodies or read source documents in the background. |
| Review reservation | A hash derived from the account, stable source identifiers and mismatch evidence. The reservation is configured for one day and contains no raw quotes. Storage deletion can lag. |
| Jira review comment | A confirmed live review posts the previewed evidence to Jira. The comment remains in Jira after refreshing Synqra, deleting a bookmark or expiring a Synqra history record. |

History writes are best effort. A failed history write does not undo a completed scan or Jira comment. Forge storage queries may take time to reflect recent changes.

## Review safeguards

Before saving a structured finding or requesting a review, Synqra reads the current sources again and checks that the evidence still matches. If the evidence has changed, rerun the scan. AI suggestions cannot be saved or used to post review comments.

Before posting, Synqra checks the comment size and reserves the request in Forge KVS. Storage failure blocks the write. An ambiguous response leaves the reservation in place because Jira might already have accepted the comment. Check Jira before retrying. The reservation limits repeat requests from the same account while it exists. Another user can still request a review.

**Check the audience before confirming.** People with access to the Jira issue may lack access to the original Confluence page. Do not post restricted information to a wider audience.

## Saved findings and update events

Open **Saved → Refresh saved findings** to compare both sources again under your current permissions. The list shows up to five records per page in storage key order. Unreadable pairs hide source identifiers and evidence. Removing a bookmark deletes the personal record. Shared monitoring markers may remain until expiry.

Saving a finding registers the page and issue for update events. A receipt only tells you that an event arrived. It does not tell you which requirement changed. Events can arrive late, be duplicated or be missed. If registration failed or expired, save again. Synqra never launches a background AI comparison or posts an automatic comment.

See the Forge event references for [Jira](https://developer.atlassian.com/platform/forge/events-reference/jira/) and [Confluence](https://developer.atlassian.com/platform/forge/events-reference/confluence/).

## Optional AI features

**Analyze requirements** requires explicit consent for each request and may incur usage charges. Synqra reads the current text from both sources and sends it to an active supported Claude Haiku model through [Forge LLMs](https://developer.atlassian.com/platform/forge/runtime-reference/forge-llms-api-reference/). Each source is limited to 12,000 characters. If no supported model is active, analysis stops. Synqra validates the response and checks exact quotes for up to six candidates. A matching quote does not guarantee the interpretation is correct. Synqra does not store the AI results in personal history.

**Ask Synqra AI** opens a separate [Rovo chat](https://developer.atlassian.com/platform/forge/apis-reference/ui-api-bridge/rovo/). The launch prompt includes the selected page ID and issue key. The [agent](https://developer.atlassian.com/platform/forge/manifest-reference/modules/rovo-agent/) uses a read-only action that reads the sources under the invoking user's permissions. It returns structured findings with bounded evidence and limitations. The action does not save history, post comments or edit the sources.
