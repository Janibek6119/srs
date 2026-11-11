import Decimal from "decimal.js";
import { z } from "zod";

const DEC_STRING_REGEX = /^[-]?\d+(\.\d+)?$/;
/**
 * by default: possibly zero, possibly negative
 * @param nonzero - Whether the number must be greater than 0.
 * @default true
 */
export const zDecimalString = (
  decimalPlaces?: number,
  opts: {
    /** @default false */
    nonzero?: boolean;
    /** @default false */
    nonnegative?: boolean;
  } = {},
) => {
  const { nonzero = false, nonnegative = false } = opts;
  return z
    .string()
    .trim()
    .transform((val, ctx) => {
      if (!DEC_STRING_REGEX.test(val)) {
        ctx.addIssue({ code: "custom", message: "Must be a valid decimal number", fatal: true });
        return z.NEVER;
      }
      if (decimalPlaces !== undefined) return val.toDecimal().toDecimalPlaces(decimalPlaces, Decimal.ROUND_FLOOR);
      return val.toDecimal();
    })
    .refine((val) => !nonzero || !val.eq(0), "Must be greater than 0")
    .refine((val) => !nonnegative || !val.lt(0), "Must be non-negative");
};

/**
 * by default: possibly zero, possibly negative
 * @param nonzero - Whether the number must be greater than 0.
 * @default true
 */
export const zDecimal = (
  decimalPlaces?: number,
  opts: {
    /** @default false */
    nonzero?: boolean;
    /** @default false */
    nonnegative?: boolean;
  } = {},
) => {
  const { nonzero = false, nonnegative = false } = opts;
  return z
    .custom<Decimal>()
    .transform((val, ctx) => {
      if (!Decimal.isDecimal(val)) {
        ctx.addIssue({ code: "custom", message: "Must be a valid Decimal", fatal: true });
        return z.NEVER;
      }
      if (decimalPlaces !== undefined) return val.toDecimalPlaces(decimalPlaces, Decimal.ROUND_FLOOR);
      return val;
    })
    .refine((val) => !nonzero || !val.eq(0), "Must be greater than 0")
    .refine((val) => !nonnegative || !val.lt(0), "Must be non-negative");
};

/**
 * by default: possibly zero, possibly negative
 * @param nonzero - Whether the number must be greater than 0.
 * @default true
 */
export function zDecimalCoerce(
  decimalPlaces?: number,
  opts: {
    /** @default false */
    nonzero?: boolean;
    /** @default false */
    nonnegative?: boolean;
  } = {},
) {
  const { nonzero = false, nonnegative = false } = opts;
  return z.union([
    zDecimal(decimalPlaces, { nonzero, nonnegative }),
    zDecimalString(decimalPlaces, { nonzero, nonnegative }),
  ]);
}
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
