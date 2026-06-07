import { useInventory } from '../../hooks/useInventory';

interface Props {
  variantId: string | null;
}

export function InventoryBadge({ variantId }: Props) {
  const { available, isLoading, isOutOfStock, isLowStock } = useInventory(variantId);

  if (!variantId || isLoading) {
    return (
      <span className="inline-block h-4 w-28 animate-pulse rounded bg-stone-200" />
    );
  }

  if (isOutOfStock) {
    return (
      <span className="flex items-center gap-1.5 text-sm font-medium text-red-600">
        <span className="h-2 w-2 rounded-full bg-red-500" />
        Out of stock
      </span>
    );
  }

  if (isLowStock) {
    return (
      <span className="flex items-center gap-1.5 text-sm font-medium text-amber-600">
        <span className="h-2 w-2 animate-pulse rounded-full bg-amber-400" />
        Only {available} left
      </span>
    );
  }

  return (
    <span className="flex items-center gap-1.5 text-sm text-stone-500">
      <span className="h-2 w-2 rounded-full bg-emerald-400" />
      In stock
    </span>
  );
}