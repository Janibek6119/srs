import { z } from "zod";

export const zStrOrNull = z
  .string()
  .trim()
  .transform((v) => v || null);
export const zDateCoerce = z.union([
  z.date(),
  z
    .string()
    .transform((val) => new Date(val))
    .refine((val) => !isNaN(val.getTime()), "Must be a valid date"),
]);
export const zRpcId = z.union([z.string(), z.number().int(), z.null(), z.undefined()]);
