<script setup lang="ts">
import { Loader2 } from "@lucide/vue";
import { MODELS } from "~~/shared/models";
import { RpcMethod } from "~~/shared/schema";
const rpc = useRpcClient();
const { data } = useAsyncData("posts-rpc", async () => {
  const d = await rpc.request(RpcMethod.GetPosts, undefined);
  return d.map((p) => new MODELS.Post.DEEP(p));
});

const submit = async (content: string) => {
  const result = await rpc.request(RpcMethod.CreatePost, { content });
  data.value = [new MODELS.Post.DEEP(result), ...(data.value ?? [])];
};
const deletePost = async (id: number) => {
  await rpc.request(RpcMethod.DeletePost, { id });
  data.value = data.value?.filter((p) => p.id !== id);
};
</script>

<template>
  <div class="mx-auto w-120 p-4">
    <PostsView v-if="data" :posts="data" :submit="submit" :delete="deletePost" />
    <Loader2 v-else class="mx-auto animate-spin" />
  </div>
</template>
