/* eslint-disable @next/next/no-img-element */
import type { Metadata } from 'next';
import Link from 'next/link';
import photos from '@/lib/menu/photos.json';

export const metadata: Metadata = { title: 'Photo credits · Menu', robots: { index: false } };

type Credit = { photo: string; title: string | null; creator: string | null; source: string; landing: string; license: string; version: string | null; licenseUrl: string | null };

const LICENCE: Record<string, string> = { by: 'CC BY', 'by-sa': 'CC BY-SA', cc0: 'CC0', pdm: 'Public domain' };

// Every outside photo on the menu, with its author and licence (CC BY / BY-SA ask for this).
// Triple Two's own photos (the burgers, the bar) are not listed: they are theirs.
export default function PhotoCredits() {
  const credits = photos.credits as Credit[];
  return (
    <div className="lx-wrap">
      <header className="lx-welcome">
        <span className="lx-eyebrow">The menu</span>
        <h1>Photo credits</h1>
      </header>
      <p className="lx-note" style={{ textAlign: 'left', maxWidth: 'none' }}>
        The Uncle B&rsquo;s burger photos and the bar photos are Triple Two&rsquo;s own. Other dish and drink photos are openly
        licensed, shown here with their authors. They are cropped and resized for the menu; some show a similar dish or the
        same brand rather than Triple Two&rsquo;s own plate.
      </p>
      <ul style={{ listStyle: 'none', padding: 0, margin: '18px 0', display: 'grid', gap: 10 }}>
        {credits.map((c) => (
          <li key={c.photo} style={{ display: 'flex', gap: 12, alignItems: 'center', fontSize: '0.82rem', color: '#bdb5a8' }}>
            <img src={c.photo} alt="" width={44} height={44} loading="lazy" style={{ borderRadius: 8, objectFit: 'cover', flexShrink: 0 }} />
            <span>
              <a href={c.landing} target="_blank" rel="noopener noreferrer" style={{ color: '#efe9df' }}>{c.title || 'Photo'}</a>
              {c.creator ? ` by ${c.creator}` : ''} · {c.licenseUrl ? <a href={c.licenseUrl} target="_blank" rel="noopener noreferrer">{LICENCE[c.license] ?? c.license}{c.version ? ` ${c.version}` : ''}</a> : (LICENCE[c.license] ?? c.license)}
              {' '}· via {c.source === 'openfoodfacts' ? 'Open Food Facts' : c.source}
            </span>
          </li>
        ))}
      </ul>
      <Link className="lx-textlink" href="/menu">← Back to the menu</Link>
    </div>
  );
}
