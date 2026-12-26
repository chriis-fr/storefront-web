// Triple Two brand constants: everything venue-specific in one place.
// Contact details come from env keys (set them on duka with /set), so a number
// changes without a code change. Anything left empty is simply not shown.

const env = (k: string) => (process.env[k] ?? '').trim();
const digits = (s: string) => s.replace(/\D/g, '');

export type Social = { id: 'instagram' | 'tiktok' | 'facebook' | 'x' | 'youtube'; label: string; handle: string; url: string };

function social(id: Social['id'], label: string, handle: string, base: string): Social | null {
  const h = handle.replace(/^@/, '').trim();
  if (!h) return null;
  return { id, label, handle: h, url: h.startsWith('http') ? h : `${base}${h}` };
}

export const BRAND = {
  name: 'Triple Two',
  longName: 'Triple Two Loresho',
  place: 'Loresho, Nairobi',
  tagline: 'Kitchen · Bar · Nyama choma',
  intro:
    'Loresho’s neighbourhood spot for nyama choma, hearty plates, fresh juices and a well-stocked bar — with the game on and the lights low.',
  // Phone numbers: up to three, comma-separated in TT_PHONES ("+254 7xx xxx xxx, +254 ...").
  phones: (env('NEXT_PUBLIC_TT_PHONES') || '+254 719 204 225').split(',').map((p) => p.trim()).filter(Boolean),
  whatsapp: digits(env('NEXT_PUBLIC_TT_WHATSAPP') || '254719204225'),
  email: env('NEXT_PUBLIC_TT_EMAIL'),
  address: env('NEXT_PUBLIC_TT_ADDRESS') || 'Loresho, Nairobi',
  mapsUrl: env('NEXT_PUBLIC_TT_MAPS_URL') || 'https://www.google.com/maps/search/?api=1&query=Triple+Two+Loresho+Nairobi',
  socials: [
    social('instagram', 'Instagram', env('NEXT_PUBLIC_TT_INSTAGRAM') || 'tripletwoloresho', 'https://instagram.com/'),
    social('tiktok', 'TikTok', env('NEXT_PUBLIC_TT_TIKTOK'), 'https://www.tiktok.com/@'),
    social('facebook', 'Facebook', env('NEXT_PUBLIC_TT_FACEBOOK'), 'https://facebook.com/'),
    social('x', 'X', env('NEXT_PUBLIC_TT_X'), 'https://x.com/'),
    social('youtube', 'YouTube', env('NEXT_PUBLIC_TT_YOUTUBE'), 'https://youtube.com/@'),
  ].filter((s): s is Social => !!s),
  logo: { white: '/tt/logo-white-240.png', whiteSmall: '/tt/logo-white-96.png', icon: '/tt/icon-512.png' },
  hero: { src: '/tt/hero-bar-900.webp', srcSet: '/tt/hero-bar-480.webp 480w, /tt/hero-bar-900.webp 900w, /tt/hero-bar-1400.webp 1400w', alt: 'The bar at Triple Two Loresho at night' },
};

export const instagram = BRAND.socials.find((s) => s.id === 'instagram') ?? null;

export function telHref(phone: string) {
  return `tel:${phone.replace(/[^\d+]/g, '')}`;
}

export function whatsappLink(message: string) {
  if (!BRAND.whatsapp) return null;
  return `https://wa.me/${BRAND.whatsapp}?text=${encodeURIComponent(message)}`;
}
