<template>
  <div class="flex-stack items-center gap-4">
    <JButton theme="secondary" @click="toggleDarkMode">{{ $t("toggleDarkMode") }}: {{ layoutStore.darkMode }}</JButton>
    <JTable :columns="cols" :rows="fmtCurrencies" striped />
    <JSelect v-model="currency" class="w-30" :options="CURRENCIES" />
    <JButton :label="$t('spawnToasts')" @click="spawnToasts" />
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
  </div>
</template>

<script setup lang="ts">
import { Loader2, Play } from "@lucide/vue";

const count = ref(0);
const loading = ref(false);
const toast = useToast();
const layoutStore = useLayoutStore();
const toggleDarkMode = () => {
  layoutStore.darkMode = !layoutStore.darkMode;
};

const CURRENCIES = ["USD", "EUR", "JPY", "GBP", "AUD"] as const;

const fmtCurrencies = computed(() => CURRENCIES.map((c) => ({ label: $t(`currencies.${c}`), value: c })));
const cols = computed(() =>
  defineTableColumns([
    { key: "label", header: $t("currencies.name") },
    { key: "value", header: $t("currencies.ticker") },
  ]),
);
const currency = ref(CURRENCIES[0]);

const spawnToasts = () => {
  toast.add({
    title: "Success",
    text: "Success message",
    type: "success",
    life: 1000,
  });
  toast.add({
    title: "Info",
    text: "Possibly long info message",
    type: "info",
    life: 2000,
  });
  toast.add({
    title: "Error",
    text: "Multi line error message multi line error message multi line error message",
    type: "error",
    life: 3000,
  });
  toast.add({
    title: "Warning",
    type: "warning",
    life: 4000,
  });
  toast.add({
    title: "No icon",
    text: "No icon message",
    type: "neutral",
  });
};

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
