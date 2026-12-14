import { notFound } from 'next/navigation';
import Link from 'next/link';
import { NOTES, STAGES, gameById, gameHref, noteHref } from '@/content/curriculum';
import { allNoteIds, loadNote } from '@/lib/notes';
import { NoteReadTracker, NoteMetaLine, LockedNotice } from '@/components/NoteClient';

export const dynamicParams = false;
export function generateStaticParams() {
  return allNoteIds().map((id) => ({ id }));
}
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const n = NOTES.find((x) => x.id === id);
  return { title: n?.title ?? 'Note' };
}

export default async function NotePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!NOTES.some((n) => n.id === id)) notFound();
  const note = loadNote(id);
  const stage = STAGES.find((s) => s.n === note.stage)!;
  const idx = stage.notes.indexOf(id);
  const all = NOTES.map((n) => n.id);
  const gi = all.indexOf(id);
  const prev = gi > 0 ? NOTES[gi - 1] : null;
  const next = gi < all.length - 1 ? NOTES[gi + 1] : null;
  const games = note.games.map((g) => gameById(g)!).filter(Boolean);
  const pages = stage.pages ?? [];

  return (
    <div className="note-grid">
      <article className="page narrow">
        <LockedNotice stage={stage.n} />
        <h1>{note.title}</h1>
        <NoteMetaLine id={id} n={idx + 1} m={stage.notes.length} stageName={`${stage.n} ${stage.name}`} minutes={note.readMinutes} />
        <div className="note-body">
          {note.sections.map((s) => (
            <section key={s.id} id={s.id} aria-labelledby={`h-${s.id}`}>
              <h2 id={`h-${s.id}`}>{s.title}</h2>
              <div className={s.id === 'the-rule' ? 'rule-box' : undefined} dangerouslySetInnerHTML={{ __html: s.html }} />
            </section>
          ))}
          <section id="play-it" aria-labelledby="h-play-it">
            <h2 id="h-play-it">Play it</h2>
            {games.length ? (
              <>
                <p>Put the rule to work straight away.</p>
                <div className="play-fixed">
                  <div className="btn-row">
                    {games.map((g, i) => (
                      <Link key={g.id} href={gameHref(g.id)} className={`btn${i === 0 ? ' primary' : ''}`}>
                        Play {g.title}
                      </Link>
                    ))}
                  </div>
                </div>
              </>
            ) : (
              <div className="btn-row">
                {pages.map((p) => (
                  <Link key={p.id} href={p.href} className="btn">
                    {p.title}
                  </Link>
                ))}
                <Link href="/today" className="btn primary">
                  Start today&apos;s 10
                </Link>
              </div>
            )}
          </section>
          <NoteReadTracker id={id} />
        </div>
        <nav className="prevnext" aria-label="Previous and next notes">
          {prev ? (
            <Link href={noteHref(prev.id)}>
              <span className="meta">Previous</span>
              <br />
              {prev.title}
            </Link>
          ) : (
            <span />
          )}
          {next ? (
            <Link href={noteHref(next.id)} className="next">
              <span className="meta">Next</span>
              <br />
              {next.title}
            </Link>
          ) : null}
        </nav>
      </article>
      <aside className="toc" aria-label="On this page">
        <div className="meta w600" style={{ marginBottom: 8 }}>On this page</div>
        {note.sections.map((s) => (
          <a key={s.id} href={`#${s.id}`}>
            {s.title}
          </a>
        ))}
        <a href="#play-it">Play it</a>
      </aside>
    </div>
  );
}
