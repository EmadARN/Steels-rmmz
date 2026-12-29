"use client";

import { quantityStep } from "@/lib/quantity";
import { useActionState } from "react";
import { addToCartAction, type AddToCartState } from "@/lib/actions/cart";
import { SubmitButton } from "./submit-button";

export function AddToCart({
  unit,
  productId,
  addLabel,
  qtyLabel,
  feedback,
}: {
  unit: string;
  productId: number;
  addLabel: string;
  qtyLabel: string;
  feedback: Record<NonNullable<AddToCartState["result"]>, string>;
}) {
  const [{ result }, action] = useActionState(addToCartAction, {});
  return (
    <>
      <form action={action} className="flex flex-wrap items-end gap-2">
        <input type="hidden" name="productId" value={productId} />
        <div>
          <label className="store-label" htmlFor="qty">
            {qtyLabel}
          </label>
          <input
            id="qty"
            name="qty"
            type="number"
            min={quantityStep(unit)}
            max="1000000"
            step={quantityStep(unit)}
            defaultValue={1}
            required
            inputMode="decimal"
            dir="ltr"
            className="store-field store-quantity tnum"
          />
        </div>
        <div className="min-w-28 flex-1">
          <SubmitButton label={addLabel} />
        </div>
      </form>
      <div aria-live="polite">
        {result && (
          <p
            className={`store-status mt-3 ${result === "added" ? "store-status--success" : "store-status--error"}`}
          >
            {feedback[result]}
          </p>
        )}
      </div>
    </>
  );
}
