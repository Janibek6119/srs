<script setup lang="ts">
import type z from "zod";
import { MODELS } from "~~/shared/models";
import type { SubmitSchema } from "~~/shared/schema";
import { Loader2 } from "@lucide/vue";

const { data } = useAsyncData("posts", async () => {
  const d = await $fetch("/api/posts");
  return d.map((p) => new MODELS.Post.DEEP(p));
});

const submit = async (content: string) => {
  const result = await $fetch("/api/posts", {
    method: "POST",
    body: { content } satisfies z.input<typeof SubmitSchema.CreatePost>,
  });
  data.value = [new MODELS.Post.DEEP(result), ...(data.value ?? [])];
};
const deletePost = async (id: number) => {
  await $fetch(`/api/posts/${id}`, {
    method: "DELETE",
  });
  data.value = data.value?.filter((p) => p.id !== id);
};
</script>

<template>
  <div class="mx-auto w-120 p-4">
    <PostsView v-if="data" :posts="data" :submit="submit" :delete="deletePost" />
    <Loader2 v-else class="mx-auto animate-spin" />
  </div>
</template>
