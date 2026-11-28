// Site content that staff change often: specials, events, opening hours, a banner
// line and gallery photos. It lives on the duka server (edited from Telegram:
// /special, /event, /hours, /banner, or by sending a photo) and is read here.
//
//   SITE_CONTENT_URL  e.g. https://duka.chains-erp.com/content/tripletwo.json
//
// Without it (local dev) or if duka can't be reached, content/site.json in this
// repo is used, so the site never breaks because content is missing.

import fallback from '@/content/site.json';

export type Special = {
  id: string;
  title: string;
  body?: string | null;
  /** KES; null = no price shown. */
  price?: number | null;
  image?: string | null;
  /** Days it runs, lowercase three letters ("fri", "sat"); empty = every day. */
  days?: string[] | null;
  /** ISO date (inclusive). */
  from?: string | null;
  until?: string | null;
};

export type SiteEvent = { id: string; title: string; date: string; time?: string | null; body?: string | null; image?: string | null };
export type OpeningHours = { days: string; open: string; close: string };
export type Photo = { src: string; alt?: string | null };

export type SiteContent = {
  banner?: string | null;
  specials: Special[];
  events: SiteEvent[];
  hours: OpeningHours[];
  gallery: Photo[];
  updatedAt?: string | null;
};

export const CONTENT_TAG = 'site-content';

function normalise(raw: Partial<SiteContent> | null | undefined): SiteContent {
  const base = fallback as SiteContent;
  return {
    banner: raw?.banner ?? null,
    specials: Array.isArray(raw?.specials) ? raw!.specials : [],
    events: Array.isArray(raw?.events) ? raw!.events : [],
    hours: Array.isArray(raw?.hours) && raw!.hours.length ? raw!.hours : base.hours,
    gallery: Array.isArray(raw?.gallery) && raw!.gallery.length ? raw!.gallery : base.gallery,
    updatedAt: raw?.updatedAt ?? null,
  };
}

export async function getSiteContent(): Promise<SiteContent> {
  const url = process.env.SITE_CONTENT_URL;
  if (!url) return normalise(fallback as SiteContent);
  try {
    const res = await fetch(url, { next: { revalidate: 60, tags: [CONTENT_TAG] }, signal: AbortSignal.timeout(2500) });
    if (!res.ok) throw new Error(String(res.status));
    return normalise((await res.json()) as Partial<SiteContent>);
  } catch {
    return normalise(fallback as SiteContent);
  }
}

// ─── What is on today (Nairobi time) ──────────────────────────────────────────

const DAYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];

export function nairobiToday(now = new Date()) {
  const ymd = new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Nairobi', year: 'numeric', month: '2-digit', day: '2-digit' }).format(now);
  const wd = new Intl.DateTimeFormat('en-US', { timeZone: 'Africa/Nairobi', weekday: 'short' }).format(now).toLowerCase().slice(0, 3);
  return { ymd, day: wd, dayIndex: DAYS.indexOf(wd) };
}

/** Specials that are running now (date window), with "today" ones first. */
export function currentSpecials(specials: Special[], now = new Date()) {
  const { ymd, day } = nairobiToday(now);
  return specials
    .filter((s) => (!s.from || s.from <= ymd) && (!s.until || s.until >= ymd))
    .map((s) => ({ ...s, today: !s.days?.length || s.days.includes(day) }))
    .sort((a, b) => Number(b.today) - Number(a.today));
}

export function upcomingEvents(events: SiteEvent[], now = new Date()) {
  const { ymd } = nairobiToday(now);
  return events.filter((e) => e.date >= ymd).sort((a, b) => a.date.localeCompare(b.date));
}

export function dayLabel(days?: string[] | null) {
  if (!days?.length) return 'Every day';
  const names: Record<string, string> = { mon: 'Mon', tue: 'Tue', wed: 'Wed', thu: 'Thu', fri: 'Fri', sat: 'Sat', sun: 'Sun' };
  return days.map((d) => names[d] ?? d).join(' · ');
}
