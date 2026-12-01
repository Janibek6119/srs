export type MaybePromise<T> = T | Promise<T>;
export type ExcludeFirstElement<T extends unknown[]> = T extends [unknown, ...infer Rest] ? Rest : never;

declare global {
  interface BigInt {
    toJSON(): string;
  }
  interface String {
    /**
     * @param n - number of digits to split by
     * @default 3,3
     */
    splitOrders(n?: number, f?: number): string;
  }
  interface Array<T> {
    upsert(item: T, cbOrKey: ((item: T) => boolean) | keyof T): number | [T];
    prependUpsert(item: T, cbOrKey: ((item: T) => boolean) | keyof T): number | [T];
  }
}

export {};
