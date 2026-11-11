import { db } from "~~/prisma/db";

export default defineEventHandler(async () => {
  const posts = await db.orm.public.Post.orderBy((p) => p.id.desc()).all();
  return posts;
});
