<template>
  <div class="flex-stack items-center gap-4">
    <h1>{{ $t("about") }}</h1>
    <JHoldButton :loading="running" @click="onClickRun" />
    <JButton :icon="Play" :loading="running" @click="onClickRun" />
    <JButton theme="info" :label="$t('clickMe', { count })" :disabled="loading" @click="count++" />
    <JButton
      theme="secondary"
      :label="$t('common.submit')"
      :disabled="!count"
      :loading="loading"
      @click="onSubmitFake"
    />
    <JButton :label="$t('home')" to="/" />
    <JInput v-model="username" class="w-60" :label="$t('username')" :placeholder="$t('common.usernamePlaceholder')" />
    <JInput
      v-model="password"
      class="w-60"
      :label="$t('password')"
      :placeholder="$t('common.passwordPlaceholder')"
      type="password"
    />
  </div>
</template>

<script setup lang="ts">
import { Loader2, Play } from "@lucide/vue";

const count = ref(0);
const loading = ref(false);
const toast = useToast();

const username = ref("");
const password = ref("");

const onSubmitFake = () => {
  loading.value = true;
  const currentCount = count.value;
  const id = toast.add({
    type: "neutral",
    icon: Loader2,
    iconClass: "animate-spin",
    title: "Submitting...",
    text: $t("submittingData", { count: currentCount }),
  });
  setTimeout(() => {
    loading.value = false;
    toast.replace(id, {
      title: "Success",
      text: $t("dataSubmittedSuccessfully", { count: currentCount }),
      type: "success",
      life: 3000,
    });
    count.value = 0;
  }, 1000);
};

const running = ref(false);
const onClickRun = async () => {
  running.value = true;
  await new Promise((resolve) => setTimeout(resolve, 2000));
  running.value = false;
};
</script>
