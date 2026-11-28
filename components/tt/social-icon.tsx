import type { Social } from '@/lib/brand';

// Simple line icons (lucide dropped brand logos), sized to sit in a 40px circle.
const PATHS: Record<Social['id'], React.ReactNode> = {
  instagram: (<><rect x="3" y="3" width="18" height="18" rx="5" /><circle cx="12" cy="12" r="4" /><circle cx="17.5" cy="6.5" r="0.6" fill="currentColor" /></>),
  tiktok: <path d="M14 3v11.5a3.5 3.5 0 1 1-3.5-3.5M14 3c.4 2.6 2.2 4.4 5 4.7" />,
  facebook: <path d="M15 3h-2.5A3.5 3.5 0 0 0 9 6.5V10H6.5v3.5H9V21h3.5v-7.5H15l.5-3.5h-3V7a1 1 0 0 1 1-1H15z" />,
  x: <path d="M4 4l16 16M20 4L4 20" />,
  youtube: (<><rect x="2.5" y="6" width="19" height="12" rx="3.5" /><path d="M10.5 9.5v5l4-2.5z" fill="currentColor" /></>),
};

export function SocialIcon({ id, size = 18 }: { id: Social['id']; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
      {PATHS[id]}
    </svg>
  );
}
