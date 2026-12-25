import type { Metadata } from 'next';
import ProductionPage from '@/views/ProductionPage';

export const metadata: Metadata = { title: 'Production' };

export default function Page() {
  return <ProductionPage />;
}
