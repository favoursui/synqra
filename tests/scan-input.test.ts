import assert from 'node:assert/strict';
import {test} from 'node:test';
import {parseConfluencePage} from '../web/src/scan-input';

const site = 'https://synqra.atlassian.net';

test('accepts a numeric page ID without needing the Forge site URL', () => {
  assert.equal(parseConfluencePage(' 12345 '), '12345');
});

test('accepts modern and legacy Confluence page URLs from the current site', () => {
  assert.equal(parseConfluencePage(site + '/wiki/spaces/ENG/pages/12345/Release+plan#Summary', site), '12345');
  assert.equal(parseConfluencePage(site + '/wiki/pages/viewpage.action?pageId=12345', site), '12345');
});

test('rejects links from another site and lookalike hosts', () => {
  assert.throws(() => parseConfluencePage('https://other.atlassian.net/wiki/spaces/ENG/pages/12345', site), /this Atlassian site/);
  assert.throws(() => parseConfluencePage(site + '.example.com/wiki/spaces/ENG/pages/12345', site), /this Atlassian site/);
  assert.throws(() => parseConfluencePage(site + '/wiki/spaces/ENG/pages/12345'), /this Atlassian site/);
});

test('rejects unsupported routes and embedded credentials', () => {
  assert.throws(() => parseConfluencePage(site + '/browse/ENG-12345?pageId=12345', site), /full browser URL/);
  assert.throws(() => parseConfluencePage('https://name@synqra.atlassian.net/wiki/spaces/ENG/pages/12345', site), /secure Confluence/);
});
