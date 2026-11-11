<script setup lang="ts">
import { Send } from "@lucide/vue";
import type { MODELS } from "~~/shared/models";
import { CreatePostSchema } from "~~/shared/schema";
import type { JInput } from "#components";

const props = defineProps<{
  posts: InstanceType<typeof MODELS.Post>[];
  submit: (content: string) => Promise<unknown>;
}>();

const inputRef = useTemplateRef<InstanceType<typeof JInput>>("newPostInput");
const newPostContent = ref("");
const isValidInput = computed(() => CreatePostSchema.safeParse({ content: newPostContent.value }).success);
const submitting = ref(false);
const handleSubmit = async () => {
  if (submitting.value) return;
  if (!isValidInput.value) return;
  submitting.value = true;
  try {
    await props.submit(newPostContent.value);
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
  <div class="flex-stack bg-foreground/8 gap-4 p-4">
    <div class="text-sm opacity-50">{{ $t("posts") }}:</div>
    <JInput ref="newPostInput" v-model="newPostContent" :disabled="submitting" @keydown.enter="handleSubmit">
      <template #actions>
        <JButton
          theme="primary"
          outlined
          size="default"
          :disabled="!isValidInput"
          :loading="submitting"
          :icon="Send"
          @click="handleSubmit"
        />
      </template>
    </JInput>
    <div v-for="post in posts" :key="post.id" class="flex-stack bg-foreground/8 gap-2 p-4">
      <div class="flex-stream justify-between text-sm opacity-50">
        <div><NuxtTime :datetime="post.createdAt" time-style="medium" date-style="short" /></div>
        <div>#{{ post.id }}</div>
      </div>
      <div class="whitespace-pre-wrap">{{ post.content }}</div>
    </div>
  </div>
</template>
