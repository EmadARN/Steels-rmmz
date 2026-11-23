import { addToCartAction } from "@/lib/actions/cart";
import { SubmitButton } from "./submit-button";
export function AddToCart({ productId, addLabel, qtyLabel }: { productId: number; addLabel: string; qtyLabel: string }) {
  return (
    <form action={addToCartAction} className="flex items-end gap-2">
      <input type="hidden" name="productId" value={productId} />
      <div>
        <label className="mb-1 block text-[11px] font-semibold text-muted" htmlFor="qty">{qtyLabel}</label>
        <input id="qty" name="qty" type="number" min="0.001" step="any" defaultValue={1} required inputMode="decimal"
          className="tnum h-11 w-24 rounded-md border border-border bg-bg px-3 text-sm outline-none focus:border-brand" />
      </div>
      <div className="flex-1"><SubmitButton label={addLabel} /></div>
    </form>
  );
}
