import type { Metadata, Viewport } from 'next';
import { Cormorant_Garamond, Inter, Oswald } from 'next/font/google';
import './globals.css';
import './tt.css';
import './lux.css';
import config from '@/storefront.config';
import { BRAND } from '@/lib/brand';

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#0a0908',
  colorScheme: 'dark',
};

const inter = Inter({ subsets: ['latin'], display: 'swap', variable: '--font-inter' });
const serif = Cormorant_Garamond({ subsets: ['latin'], display: 'swap', variable: '--font-serif', weight: ['500', '600'], style: ['normal', 'italic'] });
const oswald = Oswald({ subsets: ['latin'], display: 'swap', variable: '--font-oswald', weight: ['400', '500', '600'] });

const title = `${BRAND.longName} — ${BRAND.tagline}`;

export const metadata: Metadata = {
  title: { default: title, template: `%s | ${BRAND.name}` },
  description: BRAND.intro,
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL ?? 'http://localhost:3000'),
  applicationName: BRAND.name,
  manifest: '/manifest.webmanifest',
  appleWebApp: { capable: true, statusBarStyle: 'black-translucent', title: BRAND.name },
  icons: {
    icon: [{ url: '/tt/icon-48.png', type: 'image/png', sizes: '48x48' }, { url: '/tt/icon-192.png', type: 'image/png', sizes: '192x192' }],
    apple: [{ url: '/tt/icon-192.png' }],
  },
  openGraph: { title, description: BRAND.intro, images: ['/tt/hero-bar-1400.webp'], siteName: BRAND.longName, locale: 'en_KE', type: 'website' },
  twitter: { card: 'summary_large_image', title, description: BRAND.intro, images: ['/tt/hero-bar-1400.webp'] },
};

// Bare document only: the shop pages add the header and footer in app/(site)/layout.tsx,
// the QR menu keeps its own light frame in app/menu/layout.tsx.
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang={config.defaultLocale} className={`dark ${inter.variable} ${oswald.variable} ${serif.variable}`}>
      <body>{children}</body>
    </html>
  );
}
