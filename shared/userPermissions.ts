import type { MODELS } from "./models";
import type { ExcludeFirstElement } from "./types";

type UserDeep = InstanceType<typeof MODELS.User.DEEP>;
export const PermissionsCheckers = {
  _NEVER: (_self: UserDeep) => false,
  _ONLY_ADMIN: (self: UserDeep) => self.isAdmin,
  DELETE_POST: (self: UserDeep, authorId: string | null) => self.isAdmin || (authorId && self.id === authorId),
} as const;
export type PermissionKey = keyof typeof PermissionsCheckers;
export type PermissionArgs<K extends PermissionKey> = ExcludeFirstElement<Parameters<(typeof PermissionsCheckers)[K]>>;
