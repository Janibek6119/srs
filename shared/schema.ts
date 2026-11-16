import { z } from "zod";
import { MODELS } from "./models";
import { zRpcId } from "./utils/zod-extensions";

export const CreatePostSchema = z.object({
  content: z.string().trim().min(1),
});

export enum RpcMethod {
  GetPosts = "getPosts",
  CreatePost = "createPost",
}

export class RpcHandlerError extends Error {
  constructor(
    readonly code: RpcErrorCode,
    message: string,
  ) {
    super(message);
  }
}

export const rpcRequestSchema = z
  .object({
    jsonrpc: z.literal("2.0"),
    id: zRpcId,
  })
  .and(
    z.discriminatedUnion("method", [
      z.object({
        method: z.literal(RpcMethod.GetPosts),
        params: z.undefined().optional(),
      }),
      z.object({
        method: z.literal(RpcMethod.CreatePost),
        params: CreatePostSchema,
      }),
    ]),
  );

export const rpcResponseSchema = z
  .object({
    jsonrpc: z.literal("2.0"),
    id: zRpcId,
  })
  .and(
    z.discriminatedUnion("method", [
      z.object({
        method: z.literal(RpcMethod.GetPosts),
        result: z.array(MODELS.Post.__SCHEMA__),
      }),
      z.object({
        method: z.literal(RpcMethod.CreatePost),
        result: MODELS.Post.__SCHEMA__,
      }),
    ]),
  );

export enum RpcErrorCode {
  ParseError = -32700,
  InvalidRequest = -32600,
  MethodNotFound = -32601,
  InvalidParams = -32602,
  Internal = -32603,
  Unauthorized = -32001,
  Forbidden = -32002,
  NotFound = -32003,
  TooManyRequests = -32004,
  Conflict = -32005,
}

export const rpcErrorSchema = z.object({
  jsonrpc: z.literal("2.0"),
  id: zRpcId,
  error: z.object({
    code: z.enum(RpcErrorCode),
    message: z.string(),
  }),
});
