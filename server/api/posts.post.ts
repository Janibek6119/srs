import { db } from "~~/prisma/db";
import { CreatePostSchema } from "~~/shared/schema";

export default defineEventHandler(async (event) => {
  const { content } = await readValidatedBody(event, CreatePostSchema.parse);
  const result = await db.orm.public.Post.create({ content });
  return result;
});
