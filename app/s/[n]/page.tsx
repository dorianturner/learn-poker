import { STAGES } from '@/content/curriculum';
import { StageFolder } from '@/components/views/LearningPath';

export const dynamicParams = false;
export function generateStaticParams() {
  return STAGES.map((s) => ({ n: String(s.n) }));
}
export async function generateMetadata({ params }: { params: Promise<{ n: string }> }) {
  const { n } = await params;
  return { title: STAGES.find((s) => s.n === +n)?.name ?? 'Stage' };
}
export default async function StagePage({ params }: { params: Promise<{ n: string }> }) {
  const { n } = await params;
  return <StageFolder n={+n} />;
}
