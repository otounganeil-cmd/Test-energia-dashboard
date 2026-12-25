import type { Metadata } from 'next';
import AnalysesPage from '@/views/AnalysesPage';

export const metadata: Metadata = { title: 'Analyses' };

export default function Page() {
  return <AnalysesPage />;
}
