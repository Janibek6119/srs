<template>
  <NuxtLayout>
    <NuxtPage />
  </NuxtLayout>
  <JToast />
</template>

<script setup lang="ts">
const layoutStore = useLayoutStore();
layoutStore.darkMode = true;
useHead({
  htmlAttrs: {
    class: computed(() => (layoutStore.darkMode ? "dark" : "")),
  },
});
</script>
