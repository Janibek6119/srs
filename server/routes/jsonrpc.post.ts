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

type RpcReply = z.output<typeof rpcResponseSchema> | z.output<typeof rpcErrorSchema>;

const zJsonrpcRequestFrame = z.object({
  id: zRpcId,
  method: z.string(),
  jsonrpc: z.literal("2.0"),
  params: z.optional(z.union([z.object(), z.array(z.any()), z.undefined()])),
});

const parseJson = (raw: string | undefined): { ok: true; value: unknown } | { ok: false } => {
  if (raw === undefined) return { ok: false };
  try {
    return { ok: true, value: JSON.parse(raw) };
  } catch {
    return { ok: false };
  }
};

export default defineEventHandler(async (event): Promise<RpcReply> => {
  const parsed = parseJson(await readRawBody(event, "utf8"));
  if (!parsed.ok) return rpcError(null, RpcErrorCode.ParseError, "Parse error");
  const safeParseFrame = zJsonrpcRequestFrame.safeParse(parsed.value);
  if (!safeParseFrame.success) {
    const detectedId = z.object({ id: zRpcId }).safeParse(parsed.value);
    return rpcError(detectedId.success ? detectedId.data.id : null, RpcErrorCode.InvalidRequest, "Invalid request");
  }
  const fullJsonrpcObj = rpcRequestSchema.safeParse(parsed.value);
  if (!fullJsonrpcObj.success) {
    if (fullJsonrpcObj.error.issues.some(({ path }) => path.length === 1 && path[0] === "method"))
      return rpcError(safeParseFrame.data.id, RpcErrorCode.MethodNotFound, "Method not found");
    return rpcError(safeParseFrame.data.id, RpcErrorCode.InvalidParams, "Invalid params");
  }
  try {
    const result = await dispatchRpcHandler(fullJsonrpcObj.data.method, fullJsonrpcObj.data.params, { event });
    return rpcResponse(safeParseFrame.data.id, fullJsonrpcObj.data.method, result);
  } catch (error) {
    if (error instanceof RpcHandlerError) return rpcError(safeParseFrame.data.id, error.code, error.message);
    console.error(error);
    return rpcError(safeParseFrame.data.id, RpcErrorCode.Internal, "Internal error");
  }
});
