import type { Metadata } from 'next';
import CommercialPage from '@/views/CommercialPage';

export const metadata: Metadata = { title: 'Commercial' };

export default function Page() {
  return <CommercialPage />;
}
