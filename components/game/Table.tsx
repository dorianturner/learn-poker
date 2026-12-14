import { PCard } from './Cards';

const SEATS = ['UTG', 'HJ', 'CO', 'BTN', 'SB', 'BB'];
// slots for the four uninvolved seats: left low, left high, right high, right low
const SIDE_SLOTS = [[10, 70], [10, 30], [90, 30], [90, 70]];

export interface TableProps {
  hero: string;
  villain: string;
  heroCards: string[];
  board: string[];
  pot: number;
  heroStack: number;
  villStack: number;
  speech?: string;
  villainNote?: string;
  /** two-handed table: no folded seats */
  headsUp?: boolean;
}

/**
 * Six-seat table. Hero sits bottom centre (inverted), the villain top centre with
 * two face-down cards and a speech label; folded seats are dashed. Pot and board in the centre.
 */
export function Table({ hero, villain, heroCards, board, pot, heroStack, villStack, speech, headsUp }: TableProps) {
  const others = headsUp ? [] : SEATS.filter((s) => s !== hero && s !== villain);
  return (
    <div className="ptable" role="img" aria-label={`Table: you ${hero} with ${heroCards.join(' ')}, villain ${villain}, board ${board.join(' ') || 'none'}, pot ${pot}bb`}>
      <div className="seat" style={{ left: '50%', top: '13%' }}>
        <div className="pcards">
          <PCard down size="sm" />
          <PCard down size="sm" />
        </div>
        <span className="plate">{villain} {villStack.toFixed(1)}</span>
        {speech ? <span className="speech">{speech}</span> : null}
      </div>
      {others.map((s, i) => (
        <div key={s} className="seat folded" style={{ left: `${SIDE_SLOTS[i][0]}%`, top: `${SIDE_SLOTS[i][1]}%` }}>
          <span className="plate">{s}</span>
        </div>
      ))}
      <div className="center">
        <div className="pcards">
          {board.map((c) => (
            <PCard key={c} c={c} />
          ))}
          {Array.from({ length: 5 - board.length }, (_, i) => (
            <PCard key={`g${i}`} ghost />
          ))}
        </div>
        <span className="mono">Pot {pot.toFixed(1)}bb</span>
      </div>
      <div className="seat hero" style={{ left: '50%', top: '86%' }}>
        <div className="pcards">
          {heroCards.map((c) => (
            <PCard key={c} c={c} />
          ))}
        </div>
        <span className="plate">You · {hero} {heroStack.toFixed(1)}</span>
      </div>
    </div>
  );
}
