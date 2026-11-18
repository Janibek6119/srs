import type Decimal from "decimal.js";
import type { PermissionKey } from "./userPermissions";
export type MaybePromise<T> = T | Promise<T>;
export type ExcludeFirstElement<T extends unknown[]> = T extends [unknown, ...infer Rest] ? Rest : never;
declare module "nuxt/app" {
  interface PageMeta {
    /**
     * - `null` - anybody allowed
     * - `false` - only logged out users allowed
     * - `true` - only logged in users allowed
     * - `PermissionKey` - only logged in users allowed AND specific permission required
     * - `undefined` is automatically replaced with `null`, so:
     * @default null
     */
    permission?: PermissionKey | true | false | null | undefined;
  }
}
declare global {
  interface BigInt {
    toJSON(): string;
    toDecimal(decimals: number): Decimal;
  }
  interface String {
    /**
     * @param throwOnError - if true, will throw an error if the conversion fails
     * @default true
     */
    toDecimal<Throw extends boolean = true>(throwOnError?: Throw): Throw extends false ? Decimal | null : Decimal;
    /**
     * @param n - number of digits to split by
     * @default 3,3
     */
    splitOrders(n?: number, f?: number): string;
  }
  interface Number {
    toDecimal(): Decimal;
  }
  interface Array<T> {
    upsert(item: T, cbOrKey: ((item: T) => boolean) | keyof T): number | [T];
    prependUpsert(item: T, cbOrKey: ((item: T) => boolean) | keyof T): number | [T];
  }
}

export {};
