import {
  RpcErrorCode,
  type rpcErrorSchema,
  RpcHandlerError,
  rpcRequestSchema,
  type rpcResponseSchema,
} from "~~/shared/schema";
import { dispatchRpcHandler, rpcError, rpcResponse } from "../rpc-handlers";
import z from "zod";
import { zRpcId } from "~~/shared/utils/zod-extensions";

export default defineEventHandler(
  async (event): Promise<z.output<typeof rpcResponseSchema> | z.output<typeof rpcErrorSchema>> => {
    const safeParseId = await readValidatedBody(event, z.object({ id: zRpcId }).safeParse);
    if (!safeParseId.success) return rpcError(undefined, RpcErrorCode.InvalidRequest, "Invalid request");

    try {
      const parseResult = await readValidatedBody(event, rpcRequestSchema.safeParse);
      if (!parseResult.success) {
        if (parseResult.error.issues.some(({ path }) => path.length === 1 && path[0] === "method"))
          return rpcError(safeParseId.data.id, RpcErrorCode.MethodNotFound, "Method not found");
        return rpcError(safeParseId.data.id, RpcErrorCode.InvalidRequest, "Invalid request");
      }
      const result = await dispatchRpcHandler(parseResult.data.method, parseResult.data.params, { event });
      return rpcResponse(safeParseId.data.id, parseResult.data.method, result);
    } catch (error) {
      if (error instanceof RpcHandlerError) return rpcError(safeParseId.data.id, error.code, error.message);
      console.error(error);
      return rpcError(safeParseId.data.id, RpcErrorCode.Internal, "Internal error");
    }
  },
);
