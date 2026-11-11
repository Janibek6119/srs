import {
  rpcErrorSchema,
  RpcHandlerError,
  type rpcRequestSchema,
  rpcResponseSchema,
  type RpcMethod,
} from "~~/shared/schema";
import { v7 as uuidv7 } from "uuid";
import type z from "zod";

type RpcParams = { [M in RpcMethod]: Extract<z.input<typeof rpcRequestSchema>, { method: M }>["params"] };
type RpcResult = { [M in RpcMethod]: Extract<z.output<typeof rpcResponseSchema>, { method: M }>["result"] };
export const useRpcClient = () => {
  const requestFetch = useRequestFetch();
  const request = async <M extends RpcMethod>(method: M, params: RpcParams[M]): Promise<RpcResult[M]> => {
    const result = await requestFetch(`/jsonrpc`, {
      method: "POST",
      body: {
        jsonrpc: "2.0",
        id: uuidv7(),
        method,
        params,
      } as z.input<typeof rpcRequestSchema>,
    });
    const parsedMaybeError = rpcErrorSchema.safeParse(result);
    if (parsedMaybeError.success)
      throw new RpcHandlerError(parsedMaybeError.data.error.code, parsedMaybeError.data.error.message);
    const parsed = rpcResponseSchema.safeParse(result);
    if (!parsed.success) throw new Error("Invalid response");
    return parsed.data.result as RpcResult[M];
  };
  return { request };
};
