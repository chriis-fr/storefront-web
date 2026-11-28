import { NextResponse } from 'next/server';
import { revalidatePath, revalidateTag } from 'next/cache';
import { timingSafeEqual } from 'node:crypto';
import { CONTENT_TAG } from '@/lib/content';
import { MENU_TAG } from '@/lib/menu/source';

// Called by the duka server right after staff change a special, event, hours or
// banner from Telegram (and usable after a till price change), so the site and
// QR menu update at once instead of within the minute.
//   POST /api/revalidate   Authorization: Bearer <REVALIDATE_SECRET>   body: {"what":"content"|"menu"|"all"}
function authorised(req: Request) {
  const secret = process.env.REVALIDATE_SECRET ?? '';
  const got = (req.headers.get('authorization') ?? '').replace(/^Bearer\s+/i, '');
  if (secret.length < 16 || got.length !== secret.length) return false;
  return timingSafeEqual(Buffer.from(got), Buffer.from(secret));
}

export async function POST(req: Request) {
  if (!authorised(req)) return NextResponse.json({ error: 'Unauthorised' }, { status: 401 });
  const body = (await req.json().catch(() => ({}))) as { what?: string };
  const what = body.what ?? 'all';
  if (what === 'content' || what === 'all') revalidateTag(CONTENT_TAG);
  if (what === 'menu' || what === 'all') revalidateTag(MENU_TAG);
  revalidatePath('/', 'layout');
  return NextResponse.json({ ok: true, revalidated: what });
}
