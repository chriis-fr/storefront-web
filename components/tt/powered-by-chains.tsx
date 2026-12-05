/* eslint-disable @next/next/no-img-element */
import { CHAINS } from '@/lib/seo';

/** "Powered by Chains ERP" with the Chains logo: the site and its menu run on Chains ERP. */
export function PoweredByChains({ className }: { className?: string }) {
  return (
    <a className={`tt-chains${className ? ` ${className}` : ''}`} href={CHAINS.url} target="_blank" rel="noopener" title="Chains ERP: point of sale, online ordering and accounting">
      <span>Powered by</span>
      <img src={CHAINS.logo} alt="" width={22} height={22} loading="lazy" decoding="async" />
      <strong>Chains ERP</strong>
    </a>
  );
}
