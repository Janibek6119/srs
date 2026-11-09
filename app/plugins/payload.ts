import { MODELS } from "~~/shared/models";

export default definePayloadPlugin(() => {
  definePayloadReducer("MODELS", (value) => {
    if (typeof value !== "object" || value === null) return;
    // Matching by class name is enough but not when that's the .DEEP class.
    // So it's better to compare the prototypes
    const proto = Object.getPrototypeOf(value);
    const json = () => (value as { toJSON(): unknown }).toJSON();
    for (const [key, model] of Object.entries(MODELS)) {
      if (proto === model.prototype) return { __type: `MODELS:${key}`, json: json() };
      const deep = (model as { DEEP?: { prototype: object } }).DEEP;
      if (deep && proto === deep.prototype) return { __type: `MODELS:${key}:DEEP`, json: json() };
    }
  });
  definePayloadReviver("MODELS", (data) => {
    if (!data || typeof data.__type !== "string" || !data.__type.startsWith("MODELS:")) return;
    const [, key, deep] = data.__type.split(":") as [string, keyof typeof MODELS, "DEEP"?];
    const base = MODELS[key];
    if (!base) return;
    const ctor = (deep ? (base as { DEEP?: unknown }).DEEP : base) as
      | { new (d: unknown): unknown; __SCHEMA__: { safeParse(v: unknown): { success: boolean; data?: unknown } } }
      | undefined;
    if (!ctor) return;
    const result = ctor.__SCHEMA__.safeParse(data.json);
    if (!result.success) return;
    return new ctor(result.data);
  });
});
