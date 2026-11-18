import { z } from "zod";
import { MODELS } from "./models";
import { zRpcId } from "./utils/zod-extensions";

export const SubmitSchema = {
  CreatePost: z.object({
    content: z.string().trim().min(1),
  }),
  Register: z.object({
    username: z.string().trim().min(1),
    password: z.string().min(1),
    isAdmin: z.boolean(),
  }),
  Login: z.object({
    username: z.string().trim().min(1),
    password: z.string().min(1),
  }),
};

export enum RpcMethod {
  GetPosts = "getPosts",
  CreatePost = "createPost",
  DeletePost = "deletePost",
  Register = "register",
  Login = "login",
  Me = "me",
  Logout = "logout",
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
        params: SubmitSchema.CreatePost,
      }),
      z.object({
        method: z.literal(RpcMethod.DeletePost),
        params: z.object({ id: z.number().int() }),
      }),
      z.object({
        method: z.literal(RpcMethod.Register),
        params: SubmitSchema.Register,
      }),
      z.object({
        method: z.literal(RpcMethod.Login),
        params: SubmitSchema.Login,
      }),
      z.object({
        method: z.literal(RpcMethod.Me),
        params: z.undefined().optional(),
      }),
      z.object({
        method: z.literal(RpcMethod.Logout),
        params: z.undefined().optional(),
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
        result: z.array(MODELS.Post.DEEP.__SCHEMA__),
      }),
      z.object({
        method: z.literal(RpcMethod.CreatePost),
        result: MODELS.Post.DEEP.__SCHEMA__,
      }),
      z.object({
        method: z.literal(RpcMethod.DeletePost),
        result: z.boolean(),
      }),
      z.object({
        method: z.literal(RpcMethod.Register),
        result: MODELS.User.DEEP.__SCHEMA__,
      }),
      z.object({
        method: z.literal(RpcMethod.Login),
        result: MODELS.User.DEEP.__SCHEMA__,
      }),
      z.object({
        method: z.literal(RpcMethod.Me),
        result: z.nullable(MODELS.User.DEEP.__SCHEMA__),
      }),
      z.object({
        method: z.literal(RpcMethod.Logout),
        result: z.boolean(),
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
