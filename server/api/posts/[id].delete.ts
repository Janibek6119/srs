import z from "zod";
import { db } from "~~/prisma/db";
import { ComfyAuth } from "~~/server/comfy-auth";

export default defineEventHandler(async (event) => {
  const { id } = z.object({ id: z.coerce.number().int() }).parse(event.context.params);
  const user = await ComfyAuth.authenticate(event, "http");
  await db.transaction(async (tx) => {
    const deleted = await tx.orm.public.Post.where({ id }).delete();
    if (!deleted) throw createError({ statusCode: 404, statusMessage: "Post not found" });
    if (!user.hasPermission("DELETE_POST", deleted.authorId))
      throw createError({ statusCode: 403, statusMessage: "You are not allowed to delete this post" });
  });
});
