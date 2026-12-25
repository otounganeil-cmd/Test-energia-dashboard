'use client';

import { useMemo } from 'react';
import { useData } from '@/data/DataProvider';
import { useFilters } from '@/context/FilterContext';
import type { Dataset, Filters } from '@/types';

/** Derive a page view model from the dataset and the global filters. */
export function useView<T>(fn: (d: Dataset, f: Filters) => T) {
  const { data, loading } = useData();
  const { filters } = useFilters();
  // eslint-disable-next-line react-hooks/exhaustive-deps
  const view = useMemo(() => (data ? fn(data, filters) : null), [data, filters]);
  return { view, loading: loading || !view, filters, data };
}
