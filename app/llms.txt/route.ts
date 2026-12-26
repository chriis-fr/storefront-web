import { BRAND } from '@/lib/brand';
import { PAST_EVENTS } from '@/lib/events';
import { getMenu } from '@/lib/menu/source';
import { CHAINS, SEARCH_NAMES, siteUrl } from '@/lib/seo';

export const revalidate = 3600;

// A plain-text summary for AI assistants and scrapers, so they quote the right venue,
// menu links and contacts (https://llmstxt.org).
export async function GET() {
  const url = siteUrl();
  const { tabs } = await getMenu();
  const lines = [
    `# ${BRAND.longName}`,
    '',
    `> ${BRAND.intro}`,
    '',
    `Also searched as: ${SEARCH_NAMES.filter((n) => n !== BRAND.longName).join(', ')}.`,
    `Address: ${BRAND.address}, Kenya. Map: ${BRAND.mapsUrl}`,
    ...(BRAND.phones.length ? [`Phone: ${BRAND.phones.join(', ')}`] : []),
    ...BRAND.socials.map((s) => `${s.label}: ${s.url}`),
    '',
    '## Menu',
    'Prices are in Kenya shillings and come from the till.',
    '',
    ...tabs.map((t) => `- [${t.name}](${url}/menu/${t.id})`),
    '',
    '## Pages',
    `- [Full menu](${url}/menu)`,
    `- [Order online](${url}/search)`,
    `- [Rooms](${url}/rooms)`,
    `- [Bespoke private table](${url}/#bespoke)`,
    `- [Events](${url}/events)`,
    ...PAST_EVENTS.map((e) => `- [${e.title}](${url}/events/${e.slug}): ${e.summary}`),
    '',
    '## Technology',
    `The website, menu, online ordering and point of sale run on [${CHAINS.name}](${CHAINS.url}).`,
    '',
  ];
  return new Response(lines.join('\n'), { headers: { 'content-type': 'text/plain; charset=utf-8' } });
}
