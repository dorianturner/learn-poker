// Notes are Markdown files with front matter, compiled to HTML at build time.
import fs from 'node:fs';
import path from 'node:path';
import matter from 'gray-matter';
import { marked } from 'marked';
import { NOTES, noteById } from '@/content/curriculum';
import zlib from 'node:zlib';
import { fillFigures, type FigureData } from '@/lib/content/figures';

let DATA: FigureData | null = null;
/** The equity table and the postflop solves' settings, read once on the server for {{...}} figures. */
function figureData(): FigureData {
  if (!DATA) {
    const e = JSON.parse(fs.readFileSync(path.join(process.cwd(), 'data', 'preflop', 'equity.json'), 'utf8'));
    const m = JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(process.cwd(), 'public', 'solutions', 'manifest.json.gz'))).toString('utf8'));
    DATA = { eq: { ev: {}, eq: e.eq, pairs: e.pairs }, scenarios: m.scenarios, spots: m.spots };
  }
  return DATA;
}

export interface NoteSection { id: string; title: string; html: string }
export interface Note {
  id: string;
  title: string;
  stage: number;
  games: string[];
  prerequisites: string[];
  readMinutes: number;
  rule: string;
  sections: NoteSection[];
  /** game filter (spot ids or tags) for the Play it button */
  playFilter?: string;
}

const DIR = path.join(process.cwd(), 'content', 'notes');

const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export function loadNote(id: string): Note {
  const meta = noteById(id);
  if (!meta) throw new Error(`Unknown note ${id}`);
  const raw = fs.readFileSync(path.join(DIR, `${id}.md`), 'utf8');
  const { data, content: src } = matter(raw);
  const content = fillFigures(src, figureData());
  const parts = content.split(/^## /m).filter((p) => p.trim());
  const sections: NoteSection[] = parts.map((p) => {
    const nl = p.indexOf('\n');
    const title = p.slice(0, nl).trim();
    const body = p.slice(nl + 1).trim();
    return { id: slug(title), title, html: marked.parse(body, { async: false }) as string };
  });
  const words = content.split(/\s+/).length;
  const ruleSec = parts.find((p) => p.startsWith('The rule'));
  return {
    id,
    title: meta.title,
    stage: meta.stage,
    games: (data.games as string[]) ?? [],
    prerequisites: (data.prerequisites as string[]) ?? [],
    readMinutes: Math.max(1, Math.round(words / 200)),
    rule: ruleSec ? ruleSec.slice(ruleSec.indexOf('\n') + 1).trim() : '',
    sections: sections.filter((s) => s.id !== 'play-it'),
    playFilter: data.playFilter as string | undefined,
  };
}

export const allNoteIds = () => NOTES.map((n) => n.id);
