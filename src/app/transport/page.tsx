import type { Metadata } from 'next';
import TransportPage from '@/views/TransportPage';

export const metadata: Metadata = { title: 'Transport' };

export default function Page() {
  return <TransportPage />;
}
