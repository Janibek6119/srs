<template>
  <div class="flex-stack items-center gap-4">
    <JButton theme="secondary" @click="toggleDarkMode">{{ $t("toggleDarkMode") }}: {{ layoutStore.darkMode }}</JButton>
    <JTable :columns="cols" :rows="fmtCurrencies" striped />
    <JSelect v-model="currency" class="w-30" :options="CURRENCIES" />
    <JButton :label="$t('spawnToasts')" @click="spawnToasts" />
    <JButton :label="$t('about')" to="/about" />
  </div>
</template>

<script setup lang="ts">
const toast = useToast();
const layoutStore = useLayoutStore();
const toggleDarkMode = () => {
  layoutStore.darkMode = !layoutStore.darkMode;
};

const CURRENCIES = ["USD", "EUR", "JPY", "GBP", "AUD", "CAD", "CHF", "CNY", "SEK", "NZD"] as const;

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
</script>
