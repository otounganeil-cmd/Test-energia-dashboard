import type { Metadata } from 'next';
import DistributionPage from '@/views/DistributionPage';

export const metadata: Metadata = { title: 'Distribution' };

export default function Page() {
  return <DistributionPage />;
}
