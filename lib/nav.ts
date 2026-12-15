import { STAGES, TREE_ENTRIES, stageByN, stageHref } from '@/content/curriculum';

export interface Crumb { label: string; href?: string }

const TOP: Record<string, string> = {
  '/': 'Learning path', '/charts': 'Preflop charts', '/play': "What's the play?", '/practice': 'Practice', '/progress': 'Progress',
};

/** Breadcrumb for a path, plus the phone back link (parent folder). */
export function crumbsFor(path: string): { crumbs: Crumb[]; back: Crumb | null; title: string } {
  const p = path.replace(/\/$/, '') || '/';
  if (TOP[p]) return { crumbs: [{ label: TOP[p] }], back: p === '/' ? null : { label: 'Learn', href: '/' }, title: TOP[p] };
  const s = p.match(/^\/s\/(\d)$/);
  if (s) {
    const st = stageByN(+s[1]);
    const label = st ? `${st.n} ${st.name}` : 'Stage';
    return { crumbs: [{ label: 'Repository', href: '/' }, { label }], back: { label: 'Learn', href: '/' }, title: label };
  }
  const e = TREE_ENTRIES.find((x) => x.href === p);
  if (e) {
    if (typeof e.stage === 'number') {
      const st = STAGES.find((x) => x.n === e.stage)!;
      return {
        crumbs: [{ label: `${st.n} ${st.name}`, href: stageHref(st.n) }, { label: e.group ?? '' }, { label: e.title }],
        back: { label: `${st.n} ${st.name}`, href: stageHref(st.n) },
        title: e.title,
      };
    }
    if (e.stage === 'review') {
      return { crumbs: [{ label: 'Review' }, { label: e.title }], back: { label: 'Progress', href: '/progress' }, title: e.title };
    }
    return { crumbs: [{ label: e.title }], back: { label: 'Learn', href: '/' }, title: e.title };
  }
  return { crumbs: [{ label: 'Poker Training' }], back: { label: 'Learn', href: '/' }, title: 'Poker Training' };
}
