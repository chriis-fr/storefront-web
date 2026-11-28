'use client';

import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { Menu, X } from 'lucide-react';

/** Hamburger shown on phones and tablets with the main links plus orders and account. */
export function MobileMenu({ links }: { links: Array<{ href: string; label: string }> }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onDoc = (e: MouseEvent) => { if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false); };
    document.addEventListener('mousedown', onDoc);
    return () => document.removeEventListener('mousedown', onDoc);
  }, [open]);

  const all = [...links, { href: '/orders', label: 'My orders' }, { href: '/account', label: 'Account' }];
  return (
    <div ref={ref} className="tt-mobile-menu">
      <button type="button" className="button secondary icon-only" aria-label="Menu" aria-expanded={open} onClick={() => setOpen((v) => !v)}>
        {open ? <X size={18} /> : <Menu size={18} />}
      </button>
      {open && (
        <div role="menu" className="tt-mobile-menu__panel">
          {all.map((l) => (
            <Link key={l.href} href={l.href} onClick={() => setOpen(false)} role="menuitem">{l.label}</Link>
          ))}
        </div>
      )}
    </div>
  );
}
