import { z } from "zod";
import { customUnits, validQuantity } from "./quantity";

// The colon separates custom lines from catalog SKUs, which cannot contain it.
export const customSku = "CUSTOM:STEEL";
export const customSchema = z
  .object({
    material: z.string().trim().min(1).max(100),
    grade: z.string().trim().min(1).max(80),
    dimensions: z.string().trim().min(2).max(200),
    quantity: z
      .string()
      .trim()
      .regex(/^[0-9]+(?:[.][0-9]{1,3})?$/)
      .transform(Number),
    unit: z.enum(customUnits),
  })
  .refine((line) => validQuantity(line.quantity, line.unit), { path: ["quantity"] });
