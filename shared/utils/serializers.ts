import Decimal from "decimal.js";

type _Serializable = Date | Decimal | bigint;
export type SerializeAnything<T> =
  T extends Record<string, unknown>
    ? { [P in keyof T]: SerializeAnything<T[P]> }
    : T extends Array<infer U>
      ? Array<SerializeAnything<U>>
      : T extends _Serializable
        ? string
        : T;

export const serializeAnything = <T>(obj: T): SerializeAnything<T> => {
  if (typeof obj === "bigint") return obj.toString() as SerializeAnything<T>;
  if (typeof obj === "object") {
    if (obj === null) return null as SerializeAnything<T>;
    if (obj instanceof Date) return obj.toISOString() as SerializeAnything<T>;
    if (Decimal.isDecimal(obj)) return obj.toString() as SerializeAnything<T>;
    if (Array.isArray(obj)) return obj.map((item) => serializeAnything(item)) as SerializeAnything<T>;
    return Object.fromEntries(
      Object.entries(obj).map(([key, value]) => [key, serializeAnything(value)]),
    ) as SerializeAnything<T>;
  }
  return obj as SerializeAnything<T>;
};
