import type { Metadata } from 'next';
import HsePage from '@/views/HsePage';

export const metadata: Metadata = { title: 'HSE' };

export default function Page() {
  return <HsePage />;
}
