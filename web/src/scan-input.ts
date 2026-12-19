const pageIdPattern = /^\d{1,24}$/;

export function parseConfluencePage(value: string, siteUrl?: string): string {
  const input = value.trim();
  if (pageIdPattern.test(input)) return input;

  let link: URL;
  try {
    link = new URL(input);
  } catch {
    throw new Error('Enter a Confluence page URL or its numeric page ID.');
  }

  if (link.protocol !== 'https:' || link.username || link.password) {
    throw new Error('Use a secure Confluence page URL or enter its numeric page ID.');
  }

  if (!siteUrl || !workspaceHost(siteUrl)) {
    throw new Error('Couldn’t verify this Atlassian site. Enter the numeric ID of a page from this workspace.');
  }
  if (link.origin !== new URL(siteUrl).origin) {
    throw new Error('This link belongs to another workspace. Use a Confluence page from this Atlassian site or open Synqra on the other site.');
  }

  const pageMatch = link.pathname.match(/^\/wiki\/spaces\/[^/]+\/pages\/(\d{1,24})(?:\/|$)/);
  if (pageMatch) return pageMatch[1];

  const legacyPageId = link.searchParams.get('pageId');
  if (link.pathname === '/wiki/pages/viewpage.action' && legacyPageId && pageIdPattern.test(legacyPageId)) {
    return legacyPageId;
  }

  throw new Error('Open the Confluence page, then copy its full browser URL or enter its numeric page ID.');
}

export function workspaceHost(siteUrl?: string): string {
  if (!siteUrl) return '';
  try {
    const site = new URL(siteUrl);
    return site.protocol === 'https:' && !site.username && !site.password ? site.hostname : '';
  } catch {
    return '';
  }
}

export function scanError(error: unknown, fallback: string): string {
  const message = error instanceof Error ? error.message : typeof error === 'string' ? error : '';
  if (message.includes('Cannot read Confluence page (404)')) {
    return 'We couldn’t find this Confluence page in your current workspace. Check the page ID, make sure the page belongs to this site, and confirm you can open it.';
  }
  if (/Cannot read Confluence page \(40[13]\)/.test(message)) {
    return 'Synqra couldn’t access this Confluence page. Check your page permissions and the Confluence connection on this site.';
  }
  return message.replace(/^There was an error invoking the function\s*-\s*/i, '') || fallback;
}
