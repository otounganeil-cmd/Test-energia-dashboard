import type { Metadata } from 'next';
import ExecutivePage from '@/views/ExecutivePage';

export const metadata: Metadata = { title: 'Vue exécutive' };

export default function Page() {
  return <ExecutivePage />;
}
