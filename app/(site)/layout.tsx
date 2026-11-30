import '../tt-landing.css';
import { Header } from '@/components/layout/header';
import { Footer } from '@/components/layout/footer';
import { PwaRegister } from '@/components/pwa-register';
import { PluginProvider } from '@/plugins/provider';
import { getSiteContent } from '@/lib/content';

// Landing page and online shop: full header and footer.
export default async function SiteLayout({ children }: { children: React.ReactNode }) {
  const content = await getSiteContent();
  return (
    <>
      <PwaRegister />
      <PluginProvider>
        <Header banner={content.banner} />
        <main>{children}</main>
        <Footer hours={content.hours} />
      </PluginProvider>
    </>
  );
}
