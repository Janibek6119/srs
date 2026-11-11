<script setup lang="ts">
import type z from "zod";
import { MODELS } from "~~/shared/models";
import type { CreatePostSchema } from "~~/shared/schema";

const { data } = useAsyncData("posts", async () => {
  const d = await $fetch("/api/posts");
  return d.map((p) => new MODELS.Post(p));
});

const submit = async (content: string) => {
  const result = await $fetch("/api/posts", {
    method: "POST",
    body: { content } satisfies z.input<typeof CreatePostSchema>,
  });
  data.value = [new MODELS.Post(result), ...(data.value ?? [])];
};
</script>

<template>
  <div class="mx-auto w-120 p-4">
    <PostsView v-if="data" :posts="data" :submit="submit" />
    <Loader2 v-else class="mx-auto animate-spin" />
  </div>
</template>
