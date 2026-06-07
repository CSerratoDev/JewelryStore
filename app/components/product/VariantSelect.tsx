import { Variant } from '../../lib/types';

interface Props {
  variants: Variant[];
  selectedId: string | null;
  basePrice: number;
  onSelect: (variant: Variant) => void;
}

// Group variants by material, then by size within each material
function groupVariants(variants: Variant[]) {
  return variants.reduce<Record<string, Variant[]>>((acc, v) => {
    if (!acc[v.material]) acc[v.material] = [];
    acc[v.material].push(v);
    return acc;
  }, {});
}

export function VariantSelector({ variants, selectedId, basePrice, onSelect }: Props) {
  const groups = groupVariants(variants);

  return (
    <div className="space-y-5">
      {Object.entries(groups).map(([material, materialVariants]) => (
        <div key={material}>
          <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-stone-400">
            {material}
          </p>

          <div className="flex flex-wrap gap-2">
            {materialVariants
              .sort((a, b) => Number(a.size) - Number(b.size))
              .map((variant) => {
                const isSelected    = variant.id === selectedId;
                const isUnavailable = variant.inventory.availableQuantity === 0;
                const finalPrice    = basePrice + variant.priceDelta;

                return (
                  <button
                    key={variant.id}
                    onClick={() => !isUnavailable && onSelect(variant)}
                    disabled={isUnavailable}
                    title={isUnavailable ? 'Out of stock' : `${material}${variant.size ? ` — Size ${variant.size}` : ''}`}
                    className={[
                      'relative min-w-[3rem] rounded border px-3 py-1.5 text-sm transition-all duration-150',
                      isSelected
                        ? 'border-stone-900 bg-stone-900 text-white'
                        : 'border-stone-300 bg-white text-stone-700 hover:border-stone-600',
                      isUnavailable
                        ? 'cursor-not-allowed opacity-40 line-through'
                        : 'cursor-pointer',
                    ].join(' ')}
                  >
                    {variant.size ?? material.split(' ')[0]}
                    {variant.priceDelta > 0 && (
                      <span className="ml-1 text-xs opacity-60">
                        +${variant.priceDelta}
                      </span>
                    )}
                  </button>
                );
              })}
          </div>
        </div>
      ))}
    </div>
  );
}