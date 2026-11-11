import type z from "zod";
import {
  type RpcErrorCode,
  type rpcErrorSchema,
  RpcMethod,
  type rpcRequestSchema,
  rpcResponseSchema,
} from "~~/shared/schema";
import type { H3Event } from "h3";
import type { MaybePromise } from "~~/shared/types";
import { db } from "~~/prisma/db";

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
  [RpcMethod.GetPosts]: async () => await db.orm.public.Post.orderBy((p) => p.id.desc()).all(),
  [RpcMethod.CreatePost]: async ({ content }) => await db.orm.public.Post.create({ content }),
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
