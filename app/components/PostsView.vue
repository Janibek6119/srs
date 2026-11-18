<script setup lang="ts">
import { Send, Trash2 } from "@lucide/vue";
import type { MODELS } from "~~/shared/models";
import { SubmitSchema } from "~~/shared/schema";
import type { JInput } from "#components";

const props = defineProps<{
  posts: Array<InstanceType<typeof MODELS.Post.DEEP>>;
  submit: (content: string) => Promise<unknown>;
  delete: (id: number) => Promise<unknown>;
}>();

// defineEmits<{
//   (e: "delete", id: number): void;
// }>();

const inputRef = useTemplateRef<InstanceType<typeof JInput>>("newPostInput");
const newPostContent = ref("");
const isValidInput = computed(() => SubmitSchema.CreatePost.safeParse({ content: newPostContent.value }).success);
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
const deleting = reactive(new Set<number>());
const handleDelete = async (id: number) => {
  if (deleting.has(id)) return;
  deleting.add(id);
  try {
    await props.delete(id);
  } catch (error) {
    console.error(error);
  } finally {
    deleting.delete(id);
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
        <div class="flex-stream gap-2">
          <b>{{ post.author?.username ? `@${post.author.username}` : "[anonymous]" }}</b>
        </div>
        <JButton
          v-if="$user.value?.hasPermission('DELETE_POST', post.authorId)"
          :loading="deleting.has(post.id)"
          theme="error"
          outlined
          size="small"
          :icon="Trash2"
          @click="handleDelete(post.id)"
        />
      </div>
      <div class="whitespace-pre-wrap">{{ post.content }}</div>
      <div class="flex-stream justify-between text-sm opacity-50">
        <NuxtTime :datetime="post.createdAt" time-style="medium" date-style="short" />
      </div>
    </div>
  </div>
</template>
