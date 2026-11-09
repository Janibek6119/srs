<script setup lang="ts">
import { Send } from "@lucide/vue";
import { MODELS } from "~~/shared/models";
import { CreatePostSchema } from "~~/shared/schema";
import type { JInput } from "#components";
const { data } = await useAsyncData("posts", async () => {
  const d = await $fetch("/api/posts");
  return d.map((p) => new MODELS.Post(p)).sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime());
});

const inputRef = useTemplateRef<InstanceType<typeof JInput>>("newPostInput");
const newPostContent = ref("");
const isValidInput = computed(() => CreatePostSchema.safeParse({ content: newPostContent.value }).success);
const submitting = ref(false);
const submit = async () => {
  if (submitting.value) return;
  if (!isValidInput.value) return;
  submitting.value = true;
  try {
    const result = await $fetch("/api/posts", {
      method: "POST",
      body: { content: newPostContent.value },
    });
    data.value?.unshift(new MODELS.Post(result));
    newPostContent.value = "";
  } catch (error) {
    console.error(error);
  } finally {
    submitting.value = false;
    nextTick(() => {
      inputRef.value?.inputRef?.focus();
    });
  }
};
</script>

<template>
  <div class="p-4">
    <div class="flex-stack bg-foreground/8 mx-auto w-120 gap-4 p-4">
      <div class="text-sm opacity-50">{{ $t("posts") }}:</div>
      <JInput ref="newPostInput" v-model="newPostContent" :disabled="submitting" @keydown.enter="submit">
        <template #actions>
          <JButton
            theme="primary"
            outlined
            size="default"
            :disabled="!isValidInput"
            :loading="submitting"
            :icon="Send"
            @click="submit"
          />
        </template>
      </JInput>
      <div v-for="post in data" :key="post.id" class="flex-stack bg-foreground/8 gap-2 p-4">
        <div class="flex-stream justify-between text-sm opacity-50">
          <div><NuxtTime :datetime="post.createdAt" time-style="medium" date-style="short" /></div>
          <div>#{{ post.id }}</div>
        </div>
        <div class="whitespace-pre-wrap">{{ post.content }}</div>
      </div>
    </div>
  </div>
</template>
