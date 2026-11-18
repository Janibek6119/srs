import { db } from "~~/prisma/db";
import { ComfyAuth } from "~~/server/comfy-auth";
import { SubmitSchema } from "~~/shared/schema";
import { MODELS } from "~~/shared/models";

export default defineEventHandler(async (event) => {
  const { content } = await readValidatedBody(event, SubmitSchema.CreatePost.parse);
  const user = await ComfyAuth.tryAuthenticate(event);
  const result = await db.orm.public.Post.include("author").create({ content, authorId: user?.id });
  return new MODELS.Post.DEEP(result); // strip extra fields
});
