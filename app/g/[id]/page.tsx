import { notFound } from 'next/navigation';
import { GAMES } from '@/content/curriculum';
import { GamePage } from '@/components/game/GamePage';

export const dynamicParams = false;
export function generateStaticParams() {
  return GAMES.filter((g) => g.id !== 'today').map((g) => ({ id: g.id }));
}
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return { title: GAMES.find((g) => g.id === id)?.title ?? 'Game' };
}
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!GAMES.some((g) => g.id === id && id !== 'today')) notFound();
  return <GamePage id={id} />;
}
