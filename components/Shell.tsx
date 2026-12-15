'use client';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { GAMES, REVIEW_PAGES, STAGES, TREE_ENTRIES, gameById, noteById, noteHref, gameHref, stageHref, type TreeEntry } from '@/content/curriculum';
import { gameBadge } from '@/lib/progress/derive';
import { crumbsFor } from '@/lib/nav';
import { Icon, type IconName } from './Icon';
import { ThemeToggle } from './ThemeToggle';
import { useProgress } from './ProgressProvider';
import dynamic from 'next/dynamic';

// Account menu and sign-in code load after first paint (keeps the app shell small).
const AccountRow = dynamic(() => import('./Account').then((m) => m.AccountRow), { ssr: false, loading: () => <div style={{ height: 76 }} /> });

const SearchCtx = createContext<{ query: string; setQuery: (q: string) => void }>({ query: '', setQuery: () => {} });

function matches(q: string) {
  const t = q.trim().toLowerCase();
  if (!t) return [];
  return TREE_ENTRIES.filter((e) => e.title.toLowerCase().includes(t) || (typeof e.stage === 'number' && STAGES[e.stage - 1].name.toLowerCase().includes(t)));
}

function entryIcon(e: { kind: TreeEntry['kind'] }): IconName {
  return e.kind === 'note' ? 'file-text' : e.kind === 'game' ? 'file-code' : 'file-text';
}

function useBadges() {
  const { d, ready } = useProgress();
  return useCallback(
    (e: TreeEntry): string => {
      if (!ready) return '';
      if (e.kind === 'note') return d.notesRead.has(e.id) ? '✓' : '';
      if (e.kind === 'game') {
        const g = gameById(e.id);
        return g && g.stage > 0 ? gameBadge(g, d.bests.get(e.id)) : '';
      }
      return '';
    },
    [d, ready],
  );
}

function Row({ href, icon, label, badge, current, locked, onClick }: { href: string; icon: IconName; label: string; badge?: string; current?: boolean; locked?: boolean; onClick?: () => void }) {
  return (
    <Link href={href} className={`row${current ? ' current' : ''}${locked ? ' locked' : ''}`} aria-current={current ? 'page' : undefined} onClick={onClick}>
      <Icon name={icon} />
      <span className="label">{label}</span>
      {badge ? <span className="badge">{badge}</span> : null}
    </Link>
  );
}

function Tree() {
  const path = usePathname();
  const { d, data, setSettings, ready } = useProgress();
  const { query } = useContext(SearchCtx);
  const badge = useBadges();
  const open: string[] = (data.settings.open as string[] | undefined) ?? [`s${d.current}`];
  const toggle = (id: string) => setSettings({ open: open.includes(id) ? open.filter((x) => x !== id) : [...open, id] });

  const hits = useMemo(() => (query.trim() ? new Set(matches(query).map((e) => e.href)) : null), [query]);

  const folder = (id: string, label: string, locked: boolean, children: React.ReactNode, href?: string) => {
    const isOpen = hits ? true : open.includes(id);
    return (
      <li key={id}>
        <button type="button" className={`row${locked ? ' locked' : ''}`} aria-expanded={isOpen} onClick={() => toggle(id)}>
          <Icon name="chevron" className={`chev${isOpen ? ' open' : ''}`} />
          <Icon name="folder" />
          <span className="label">{label}</span>
          {href ? (
            <Link href={href} className="badge" aria-label={`Open ${label}`} onClick={(ev) => ev.stopPropagation()}>
              <Icon name="arrow-up-right" />
            </Link>
          ) : null}
        </button>
        {isOpen ? <ul className="tree">{children}</ul> : null}
      </li>
    );
  };

  const entryRow = (e: TreeEntry) =>
    !hits || hits.has(e.href) ? (
      <li key={e.href}>
        <Row href={e.href} icon={entryIcon(e)} label={e.title} badge={badge(e)} current={path === e.href} />
      </li>
    ) : null;

  const group = (stageN: number, name: string, entries: TreeEntry[]) => {
    const visible = entries.filter((e) => !hits || hits.has(e.href));
    if (!visible.length) return null;
    return (
      <li key={name}>
        <div className="group-label">{name}</div>
        <ul className="tree">{entries.map(entryRow)}</ul>
      </li>
    );
  };

  return (
    <ul className="tree" aria-label="Repository">
      {STAGES.map((s) => {
        const entries = TREE_ENTRIES.filter((e) => e.stage === s.n);
        if (hits && !entries.some((e) => hits.has(e.href))) return null;
        return folder(
          `s${s.n}`,
          `${s.n} ${s.name}`,
          false,
          <>
            {group(s.n, 'Notes', entries.filter((e) => e.group === 'Notes'))}
            {[...new Set(entries.map((e) => e.group).filter((g): g is string => !!g && !['Notes', 'Games', 'Pages'].includes(g)))].map((g) => group(s.n, g, entries.filter((e) => e.group === g)))}
            {group(s.n, 'Games', entries.filter((e) => e.group === 'Games'))}
            {group(s.n, 'Pages', entries.filter((e) => e.group === 'Pages'))}
          </>,
          stageHref(s.n),
        );
      })}
      {!hits || REVIEW_PAGES.some((p) => hits.has(p.href))
        ? folder('review', 'Review', false, <>{TREE_ENTRIES.filter((e) => e.stage === 'review').map(entryRow)}</>)
        : null}
    </ul>
  );
}

function Sidebar() {
  const path = usePathname();
  const { d, ready } = useProgress();
  return (
    <aside className="sidebar" aria-label="Sidebar">
      <Link href="/" className="brand">
        <b>Poker Training</b>
        <span>Repository</span>
      </Link>
      <div className="sidebar-scroll">
        <nav className="nav" aria-label="Main">
          <Row href="/" icon="folder" label="Learning path" badge={ready ? `${d.current}/6` : ''} current={path === '/'} />
          <Row href="/play" icon="file-code" label="What's the play?" current={path === '/play'} />
          <Row href="/practice" icon="file-code" label="Practice" current={path === '/practice'} />
          <Row href="/progress" icon="file-text" label="Progress" current={path === '/progress'} />
        </nav>
        <div className="section-label">Repository</div>
        <Tree />
      </div>
      <AccountRow />
    </aside>
  );
}

function SearchBox() {
  const { query, setQuery } = useContext(SearchCtx);
  const router = useRouter();
  const ref = useRef<HTMLInputElement>(null);
  const [active, setActive] = useState(0);
  const hits = matches(query).slice(0, 12);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (e.key === '/' && !['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName) && !t.isContentEditable) {
        e.preventDefault();
        ref.current?.focus();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  return (
    <div className="search" role="search">
      <Icon name="search" />
      <input
        ref={ref}
        className="input"
        type="search"
        placeholder="Search notes and games"
        aria-label="Search notes and games"
        value={query}
        onChange={(e) => {
          setQuery(e.target.value);
          setActive(0);
        }}
        onKeyDown={(e) => {
          if (e.key === 'Enter' && hits[active]) {
            router.push(hits[active].href);
            setQuery('');
            ref.current?.blur();
          } else if (e.key === 'Escape') {
            setQuery('');
            ref.current?.blur();
          } else if (e.key === 'ArrowDown') {
            e.preventDefault();
            setActive((a) => Math.min(a + 1, hits.length - 1));
          } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            setActive((a) => Math.max(a - 1, 0));
          }
        }}
      />
      {!query ? <kbd className="key">/</kbd> : null}
      {query && hits.length ? (
        <div className="results" role="listbox">
          {hits.map((h, i) => (
            <Link key={h.href} href={h.href} className={`row${i === active ? ' active' : ''}`} onClick={() => setQuery('')} role="option" aria-selected={i === active}>
              <Icon name={entryIcon(h)} />
              <span className="label">{h.title}</span>
              <span className="badge">{typeof h.stage === 'number' ? `Stage ${h.stage}` : h.stage === 'review' ? 'Review' : ''}</span>
            </Link>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function TopBar() {
  const path = usePathname();
  const { crumbs } = crumbsFor(path);
  return (
    <header className="topbar">
      <nav className="crumbs" aria-label="Breadcrumb">
        {crumbs.map((c, i) => (
          <span key={i} style={{ display: 'contents' }}>
            {i > 0 ? <span className="muted">/</span> : null}
            {i === crumbs.length - 1 ? <span className="last">{c.label}</span> : c.href ? <Link href={c.href}>{c.label}</Link> : <span className="muted">{c.label}</span>}
          </span>
        ))}
      </nav>
      <SearchBox />
      <ThemeToggle />
    </header>
  );
}

function PhoneTop({ onSearch }: { onSearch: () => void }) {
  const path = usePathname();
  const { back, title } = crumbsFor(path);
  return (
    <header className="phone-top">
      {back ? (
        <Link href={back.href ?? '/'} className="back">
          <Icon name="chevron-left" />
          <span style={{ overflow: 'hidden', textOverflow: 'ellipsis' }}>{back.label}</span>
        </Link>
      ) : (
        <span style={{ width: 8 }} />
      )}
      <span className="title">{title}</span>
      <ThemeToggle />
      <button type="button" className="icon-btn" aria-label="Search" onClick={onSearch}>
        <Icon name="search" />
      </button>
    </header>
  );
}

function PhoneSearch({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [q, setQ] = useState('');
  const ref = useRef<HTMLInputElement>(null);
  const router = useRouter();
  useEffect(() => {
    if (open) ref.current?.focus();
    else setQ('');
  }, [open]);
  const hits = q ? matches(q) : TREE_ENTRIES;
  return (
    <div className="phone-search" hidden={!open} role="dialog" aria-label="Search">
      <div className="bar-row">
        <input
          ref={ref}
          className="input"
          type="search"
          placeholder="Search notes and games"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && hits[0]) {
              router.push(hits[0].href);
              onClose();
            }
            if (e.key === 'Escape') onClose();
          }}
        />
        <button type="button" className="btn ghost" onClick={onClose}>
          Cancel
        </button>
      </div>
      <ul className="list">
        {hits.map((h) => (
          <li key={h.href}>
            <Link href={h.href} className="row" onClick={onClose}>
              <Icon name={entryIcon(h)} />
              <span className="label">{h.title}</span>
              <span className="badge">{typeof h.stage === 'number' ? `Stage ${h.stage}` : ''}</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

function TabBar() {
  const path = usePathname();
  // a game opened from Practice carries ?mode=practice; otherwise it belongs to Learn
  const [practiceGame, setPracticeGame] = useState(false);
  useEffect(() => setPracticeGame(path.startsWith('/g/') && new URLSearchParams(window.location.search).get('mode') === 'practice'), [path]);
  const tabs: { href: string; label: string; icon: IconName; on: boolean }[] = [
    { href: '/', label: 'Learn', icon: 'folder', on: path === '/' || path.startsWith('/s/') || path.startsWith('/n/') || (path.startsWith('/g/') && !practiceGame) },
    { href: '/play', label: 'Play', icon: 'file-code', on: path === '/play' },
    { href: '/practice', label: 'Practice', icon: 'file-code', on: path === '/practice' || practiceGame },
    { href: '/progress', label: 'Progress', icon: 'file-text', on: path === '/progress' || path.startsWith('/review') || path.startsWith('/real') },
  ];
  return (
    <nav className="tabbar" aria-label="Tabs">
      {tabs.map((t) => (
        <Link key={t.href} href={t.href} className={t.on ? 'on' : ''} aria-current={t.on ? 'page' : undefined}>
          <Icon name={t.icon} />
          {t.label}
        </Link>
      ))}
    </nav>
  );
}

export function Shell({ children }: { children: React.ReactNode }) {
  const [query, setQuery] = useState('');
  const [phoneSearch, setPhoneSearch] = useState(false);
  return (
    <SearchCtx.Provider value={{ query, setQuery }}>
      <div className="shell">
        <Sidebar />
        <div className="main">
          <TopBar />
          <PhoneTop onSearch={() => setPhoneSearch(true)} />
          <main className="content" id="main">
            {children}
          </main>
        </div>
      </div>
      <PhoneSearch open={phoneSearch} onClose={() => setPhoneSearch(false)} />
      <TabBar />
    </SearchCtx.Provider>
  );
}

export { noteHref, gameHref, noteById, GAMES };
