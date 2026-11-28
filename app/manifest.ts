import type { MetadataRoute } from 'next';
import { BRAND } from '@/lib/brand';

// Installable app: guests who add the menu to their home screen land on it directly.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: BRAND.longName,
    short_name: BRAND.name,
    description: BRAND.intro,
    start_url: '/menu',
    scope: '/',
    display: 'standalone',
    orientation: 'portrait',
    background_color: '#0a0908',
    theme_color: '#0a0908',
    icons: [
      { src: '/tt/icon-192.png', sizes: '192x192', type: 'image/png', purpose: 'any' },
      { src: '/tt/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
      { src: '/tt/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
    ],
  };
}
