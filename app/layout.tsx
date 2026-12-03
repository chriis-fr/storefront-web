import type { Metadata, Viewport } from 'next';
import { Inter, Oswald } from 'next/font/google';
import localFont from 'next/font/local';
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
// The menu's serif, self-hosted (SIL Open Font License) so builds never depend on
// reaching fonts.googleapis.com — the duka build server failed to fetch it once.
const serif = localFont({
  src: [
    { path: './fonts/cormorant-garamond-latin-500-normal.woff2', weight: '500', style: 'normal' },
    { path: './fonts/cormorant-garamond-latin-600-normal.woff2', weight: '600', style: 'normal' },
    { path: './fonts/cormorant-garamond-latin-500-italic.woff2', weight: '500', style: 'italic' },
  ],
  display: 'swap',
  variable: '--font-serif',
  fallback: ['Georgia', 'Times New Roman', 'serif'],
});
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
