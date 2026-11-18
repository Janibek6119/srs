import type z from "zod";
import {
  RpcErrorCode,
  type rpcErrorSchema,
  RpcHandlerError,
  RpcMethod,
  type rpcRequestSchema,
  rpcResponseSchema,
} from "~~/shared/schema";
import type { H3Event } from "h3";
import type { MaybePromise } from "~~/shared/types";
import { db } from "~~/prisma/db";
import { ComfyAuth } from "./comfy-auth";

export function rpcError(
  id: string | number | null | undefined,
  code: RpcErrorCode,
  message: string,
): z.output<typeof rpcErrorSchema> {
  return { jsonrpc: "2.0", id, error: { code, message } };
}

type RpcParams = { [M in RpcMethod]: Extract<z.output<typeof rpcRequestSchema>, { method: M }>["params"] };
type RpcResults = { [M in RpcMethod]: Extract<z.input<typeof rpcResponseSchema>, { method: M }>["result"] };
type RpcContext = { event: H3Event };
const RPC_HANDLERS: {
  [M in RpcMethod]: (params: RpcParams[M], ctx: RpcContext) => MaybePromise<RpcResults[M]>;
} = {
  [RpcMethod.GetPosts]: async () =>
    await db.orm.public.Post.orderBy((p) => p.id.desc())
      .include("author")
      .all(),
  [RpcMethod.CreatePost]: async ({ content }, { event }) => {
    const maybeUser = await ComfyAuth.tryAuthenticate(event);
    return await db.orm.public.Post.include("author").create({ content, authorId: maybeUser?.id });
  },
  [RpcMethod.DeletePost]: async ({ id }, { event }) => {
    const user = await ComfyAuth.authenticate(event, "rpc");
    await db.transaction(async (tx) => {
      const deleted = await tx.orm.public.Post.where({ id }).delete();
      if (!deleted) throw createError({ statusCode: 404, statusMessage: "Post not found" });
      if (!user.hasPermission("DELETE_POST", deleted.authorId))
        throw createError({ statusCode: 403, statusMessage: "You are not allowed to delete this post" });
    });
    return true;
  },
  [RpcMethod.Login]: async ({ username, password }, { event }) => {
    const userDeep = await db.orm.public.User.where({ username }).include("sessions").first();
    if (!userDeep) throw new RpcHandlerError(RpcErrorCode.Unauthorized, "Invalid username or password");
    if (!(await ComfyAuth.verifyPassword(password, userDeep.passwordHash)))
      throw new RpcHandlerError(RpcErrorCode.Unauthorized, "Invalid username or password");
    const newSession = await ComfyAuth.createAndSetSession(event, userDeep.id);
    return { ...userDeep, sessions: [newSession, ...userDeep.sessions] };
  },
  [RpcMethod.Register]: async ({ username, password, isAdmin }, { event }) => {
    const alreadyExists = await db.orm.public.User.where({ username }).first();
    if (alreadyExists) throw new RpcHandlerError(RpcErrorCode.Conflict, "Username already exists");
    const userDeep = await db.orm.public.User.create({
      username,
      passwordHash: await ComfyAuth.hashPassword(password),
      isAdmin,
    });
    const newSession = await ComfyAuth.createAndSetSession(event, userDeep.id);
    return { ...userDeep, sessions: [newSession] };
  },
  [RpcMethod.Me]: (_, { event }) => ComfyAuth.tryAuthenticate(event),
  [RpcMethod.Logout]: async (_, { event }) => {
    const readSession = await ComfyAuth.getSessionToken(event);
    if (!readSession) throw new RpcHandlerError(RpcErrorCode.Unauthorized, "No session found");
    const deleted = await db.orm.public.Session.where({ id: readSession.sid }).delete();
    if (!deleted) throw new RpcHandlerError(RpcErrorCode.Unauthorized, "No session found");
    ComfyAuth.deleteCookie(event);
    return true;
  },
};

export const dispatchRpcHandler = <M extends RpcMethod>(
  method: M,
  params: RpcParams[M],
  ctx: RpcContext,
): MaybePromise<RpcResults[M]> => RPC_HANDLERS[method](params, ctx);

export const rpcResponse = <M extends RpcMethod>(
  id: string | number | null | undefined,
  method: M,
  result: RpcResults[M],
  // parse to strip possible extra fields
): z.output<typeof rpcResponseSchema> => rpcResponseSchema.parse({ jsonrpc: "2.0", id, method, result });
