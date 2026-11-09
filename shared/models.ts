import { z, type ZodObject } from "zod";
import { serializeAnything, type SerializeAnything } from "./utils/serializers";
import type { Models } from "~~/prisma/contract";
import { zDateCoerce } from "./utils/zod-extensions";

// eslint-disable-next-line @typescript-eslint/no-explicit-any -- `unknown` would reject class instances
type _ModelInput<Z extends ZodObject> = (z.input<Z> | z.output<Z>) & Record<string, any>;

abstract class BaseModel {
  toJSON(): SerializeAnything<this> {
    return serializeAnything(this);
  }
}

function Model<Z extends ZodObject>(schema: Z) {
  abstract class Model extends BaseModel {
    static readonly __SCHEMA__ = schema;
    constructor(data: _ModelInput<Z>) {
      super();
      Object.assign(this, new.target.__SCHEMA__.parse(data));
    }
  }
  return Model as Omit<typeof Model, "prototype"> & (abstract new (data: _ModelInput<Z>) => Model & z.output<Z>);
}

class Post extends Model(
  z.object({
    id: z.number().int(),
    createdAt: zDateCoerce,
    content: z.string().trim(),
  }) satisfies z.ZodType<Models.public_Post>,
) {
  get fmtDate() {
    return this.createdAt.toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" });
  }
  // Just a reference, remove later when we have a real deep model elsewhere
  // private static readonly DEEP_SCHEMA = Post.__SCHEMA__.extend({ someRelation: z.object({ id: z.number().int() }) });
  // static DEEP = class extends Post implements z.output<typeof Post.DEEP_SCHEMA> {
  //   static override readonly __SCHEMA__ = Post.DEEP_SCHEMA;
  //   declare someRelation: { id: number };
  //   /* eslint-disable-next-line @typescript-eslint/no-useless-constructor -- need this to spcify the DEEP's constructor input */
  //   constructor(data: _ModelInput<typeof Post.DEEP_SCHEMA>) {
  //     super(data);
  //   }
  //   get fmtData() {
  //     return `${this.fmtDate}:${this.someRelation.id}`;
  //   }
  // };
}

export const MODELS = {
  Post,
} as const;
