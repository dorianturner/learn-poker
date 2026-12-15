import { notFound } from 'next/navigation';
import { SeatCharts } from '@/components/views/Charts';
import { SEAT_KEYS, SEAT_LABEL, seatFromSlug, seatSlug } from '@/lib/poker/situations';

export const dynamicParams = false;
export function generateStaticParams() {
  return SEAT_KEYS.map((k) => ({ seat: seatSlug(k) }));
}
export async function generateMetadata({ params }: { params: Promise<{ seat: string }> }) {
  const { seat } = await params;
  const k = seatFromSlug(seat);
  return { title: k ? `${SEAT_LABEL[k]} chart` : 'Chart' };
}
export default async function SeatChartPage({ params }: { params: Promise<{ seat: string }> }) {
  const { seat } = await params;
  const k = seatFromSlug(seat);
  if (!k) notFound();
  return <SeatCharts seat={k} />;
}
