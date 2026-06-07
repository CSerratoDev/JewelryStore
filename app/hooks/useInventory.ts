import useSWR from 'swr';
import { api } from '../lib/api';

interface UseInventoryResult {
  available: number;
  isLoading: boolean;
  isOutOfStock: boolean;
  isLowStock: boolean;      // true when ≤ 3 remaining
}

// SWR fetcher — must throw on error for SWR error handling to work
const fetcher = (variantId: string) =>
  api.inventory.check(variantId).then((r) => r.availableQuantity);

export function useInventory(variantId: string | null): UseInventoryResult {
  const { data, isLoading } = useSWR(
    variantId ? `inventory-${variantId}` : null,  // null key = disabled
    () => fetcher(variantId!),
    {
      refreshInterval: 30_000,   // re-poll every 30s — catches stock changes
      revalidateOnFocus: true,   // re-check when user tabs back in
      dedupingInterval: 5_000,   // prevent duplicate calls within 5s
    },
  );

  const available = data ?? 0;

  return {
    available,
    isLoading,
    isOutOfStock: !isLoading && available === 0,
    isLowStock:   !isLoading && available > 0 && available <= 3,
  };
}