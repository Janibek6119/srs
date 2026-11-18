/* eslint-disable @typescript-eslint/no-useless-constructor */
import type { Scalars } from "@prisma/orm-postgres/family-contract/types";
import { z, type ZodObject } from "zod";
import { serializeAnything, type SerializeAnything } from "./utils/serializers";
import type { Models } from "~~/prisma/contract";
import { zDateCoerce } from "./utils/zod-extensions";
import { PermissionsCheckers, type PermissionArgs, type PermissionKey } from "./userPermissions";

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
    authorId: z.string().nullable(),
  }) satisfies z.ZodType<Scalars<Models.public_Post>>,
) {
  get fmtDate() {
    return this.createdAt.toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" });
  }
  private static readonly DEEP_SCHEMA = Post.__SCHEMA__.extend({
    author: z.nullable(z.lazy(() => User.__SCHEMA__.pick({ username: true }))),
  });
  static DEEP = class extends Post implements z.output<typeof Post.DEEP_SCHEMA> {
    static override readonly __SCHEMA__ = Post.DEEP_SCHEMA;
    declare author: z.output<typeof Post.DEEP_SCHEMA.shape.author> | null;
    constructor(data: _ModelInput<typeof Post.DEEP_SCHEMA>) {
      super(data);
    }
  };
}

class Session extends Model(
  z.object({
    id: z.string(),
    createdAt: zDateCoerce,
    updatedAt: zDateCoerce,
    tokenHash: z.string(),
    userId: z.string(),
  }) satisfies z.ZodType<Scalars<Models.public_Session>>,
) {
  private static readonly DEEP_SCHEMA = Session.__SCHEMA__.extend({
    user: z.lazy(() => User.__SCHEMA__),
  });
  static DEEP = class extends Session implements z.output<typeof Session.DEEP_SCHEMA> {
    static override readonly __SCHEMA__ = Session.DEEP_SCHEMA;
    declare user: User;
    constructor(data: _ModelInput<typeof Session.DEEP_SCHEMA>) {
      super(data);
      this.user = new User(data.user);
    }
  };
}

class User extends Model(
  z.object({
    id: z.string(),
    createdAt: zDateCoerce,
    updatedAt: zDateCoerce,
    username: z.string(),
    // passwordHash: z.string(),
    isAdmin: z.boolean(),
  }) satisfies z.ZodType<Omit<Scalars<Models.public_User>, "passwordHash">>,
) {
  private static readonly DEEP_SCHEMA = User.__SCHEMA__.extend({
    sessions: z.array(Session.__SCHEMA__),
  });
  static DEEP = class extends User implements z.output<typeof User.DEEP_SCHEMA> {
    static override readonly __SCHEMA__ = User.DEEP_SCHEMA;
    declare sessions: Session[];
    constructor(data: _ModelInput<typeof User.DEEP_SCHEMA>) {
      super(data);
      this.sessions = data.sessions.map((session) => new Session(session));
    }
    hasPermission<K extends PermissionKey>(permission: K, ...args: PermissionArgs<K>): boolean {
      return (
        PermissionsCheckers[permission] as (
          self: InstanceType<typeof MODELS.User.DEEP>,
          ...args: PermissionArgs<K>
        ) => boolean
      )(this, ...args);
    }
    get fallbackHomepage() {
      return "/profile";
    }
  };
}

export const MODELS = {
  Post,
  Session,
  User,
} as const;
