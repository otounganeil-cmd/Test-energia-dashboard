'use client';

import type { ReactNode } from 'react';
import { DataProvider } from '@/data/DataProvider';
import { FilterProvider } from '@/context/FilterContext';
import { ExportProvider } from '@/context/ExportContext';

export function Providers({ children }: { children: ReactNode }) {
  return (
    <DataProvider>
      <FilterProvider>
        <ExportProvider>{children}</ExportProvider>
      </FilterProvider>
    </DataProvider>
  );
}
