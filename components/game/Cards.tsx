import { RANKS, SUIT_NAMES, SUIT_SYMBOLS, parseCard, rankOf, suitOf, type Card } from '@/lib/poker/cards';

const rankLabel = (r: number) => (RANKS[r] === 'T' ? '10' : RANKS[r]);

export function PCard({ c, size, down, ghost }: { c?: Card | string; size?: 'sm'; down?: boolean; ghost?: boolean }) {
  if (down || c === undefined)
    return <span className={`pcard${size === 'sm' ? ' sm' : ''} ${ghost ? 'ghost' : 'down'}`} aria-label={ghost ? 'No card yet' : 'Face-down card'} />;
  const card = typeof c === 'string' ? parseCard(c) : c;
  const r = rankOf(card), s = suitOf(card);
  return (
    <span className={`pcard${size === 'sm' ? ' sm' : ''}`} aria-label={`${rankLabel(r)} of ${SUIT_NAMES[s]}`} role="img">
      <span aria-hidden="true">{rankLabel(r)}</span>
      <span className="s" aria-hidden="true">{SUIT_SYMBOLS[s]}</span>
    </span>
  );
}

export function PCards({ cards, size, label, pad }: { cards: (Card | string)[]; size?: 'sm'; label?: string; pad?: number }) {
  const ghosts = pad ? Math.max(0, pad - cards.length) : 0;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 4 }}>
      {label ? <span className="hand-label">{label}</span> : null}
      <div className="pcards">
        {cards.map((c, i) => (
          <PCard key={i} c={c} size={size} />
        ))}
        {Array.from({ length: ghosts }, (_, i) => (
          <PCard key={`g${i}`} ghost size={size} />
        ))}
      </div>
    </div>
  );
}

/** Text form like "A♠ K♦" for lists. */
export function cardText(c: Card | string) {
  const card = typeof c === 'string' ? parseCard(c) : c;
  return `${RANKS[rankOf(card)]}${SUIT_SYMBOLS[suitOf(card)]}`;
}
export const cardsText = (cs: (Card | string)[]) => cs.map(cardText).join(' ');
