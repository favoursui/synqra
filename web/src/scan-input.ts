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

  if (!siteUrl || link.origin !== new URL(siteUrl).origin) {
    throw new Error('Use a Confluence page URL on this Atlassian site or enter its numeric page ID.');
  }

  const pageMatch = link.pathname.match(/^\/wiki\/spaces\/[^/]+\/pages\/(\d{1,24})(?:\/|$)/);
  if (pageMatch) return pageMatch[1];

  const legacyPageId = link.searchParams.get('pageId');
  if (link.pathname === '/wiki/pages/viewpage.action' && legacyPageId && pageIdPattern.test(legacyPageId)) {
    return legacyPageId;
  }

  throw new Error('Open the Confluence page, then copy its full browser URL or enter its numeric page ID.');
}
