import type { Metadata } from 'next';
import MaintenancePage from '@/views/MaintenancePage';

export const metadata: Metadata = { title: 'Maintenance' };

export default function Page() {
  return <MaintenancePage />;
}
