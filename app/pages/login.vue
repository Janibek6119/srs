<script setup lang="ts">
import { RpcHandlerError, SubmitSchema } from "~~/shared/schema";

definePageMeta({ permission: false });
const userStore = useUserStore();
const toast = useToast();

const { values, isSubmitting, isValid, onSubmit } = useForm({
  initial: {
    username: "",
    password: "",
  },
  schema: SubmitSchema.Login,
  options: {
    resetOnSubmitSuccess: false,
    openEnded: true,
  },
  submit: async (v) => {
    try {
      await userStore.login(v.username, v.password);
    } catch (error) {
      isSubmitting.value = false;
      if (error instanceof RpcHandlerError) {
        toast.add({
          title: `RPC Error ${error.code}`,
          text: error.message,
          type: "error",
          life: 5000,
        });
      } else if (error instanceof Error) {
        toast.add({
          title: "Unknown Error",
          text: error.message,
          type: "error",
          life: 5000,
        });
      } else {
        toast.add({
          title: "Unknown Error",
          type: "error",
          life: 5000,
        });
      }
    }
  },
});
</script>

<template>
  <form class="flex-stack items-center gap-4" @submit.prevent="onSubmit">
    <JInput
      v-model="values.username"
      class="w-60"
      :label="$t('username')"
      :placeholder="$t('common.usernamePlaceholder')"
    />
    <JInput
      v-model="values.password"
      class="w-60"
      :label="$t('password')"
      :placeholder="$t('common.passwordPlaceholder')"
      type="password"
    />
    <JButton :label="$t('login')" :disabled="!isValid || isSubmitting" type="submit" />
  </form>
</template>
