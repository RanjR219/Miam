import { queryOptions } from '@tanstack/react-query';
import type { Kitchen } from '@miam/shared';
import { api } from '../api.ts';

export const kitchenQuery = queryOptions({
  queryKey: ['kitchen'],
  queryFn: () => api<Kitchen>('/api/kitchen'),
});
