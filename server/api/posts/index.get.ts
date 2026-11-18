import { db } from "~~/prisma/db";
import { MODELS } from "~~/shared/models";

export default defineEventHandler(async () => {
  const posts = await db.orm.public.Post.orderBy((p) => p.id.desc())
    .include("author")
    .all();
  return posts.map((p) => new MODELS.Post.DEEP(p)); // strip extra fields
});
