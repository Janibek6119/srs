<script setup lang="ts">
import z from "zod";
import { SubmitSchema } from "~~/shared/schema";

definePageMeta({ permission: false });
const userStore = useUserStore();

const { values, isSubmitting, isValid, onSubmit, errors } = useForm({
  initial: {
    username: "",
    password: "",
    repeatPassword: "",
    isAdmin: false,
  },
  schema: SubmitSchema.Register.extend({ repeatPassword: z.string().min(1) }).refine(
    (v) => v.password === v.repeatPassword,
    {
      path: ["repeatPassword"],
      message: "common.passwordsDoNotMatch",
    },
  ),
  options: {
    resetOnSubmitSuccess: false,
    openEnded: true,
  },
  submit: async (v) => {
    await userStore.register(v.username, v.password, v.isAdmin);
  },
});
</script>

<template>
  <div class="flex-stack items-center gap-4">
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
    <JInput
      v-model="values.repeatPassword"
      class="w-60"
      :label="$t('common.repeatPassword')"
      :placeholder="$t('common.repeatPasswordPlaceholder')"
      type="password"
      :invalid="!!errors.get('repeatPassword')"
      :message="errors.get('repeatPassword') ? $t('common.passwordsDoNotMatch') : undefined"
    />
    <div class="flex-stream gap-2">
      <input id="isAdmin" v-model="values.isAdmin" type="checkbox" />
      <label for="isAdmin">{{ $t("isAdmin") }}</label>
    </div>
    <JButton :label="$t('register')" :disabled="!isValid || isSubmitting" @click="onSubmit" />
  </div>
</template>
