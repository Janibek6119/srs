<script setup lang="ts">
const remakeStore = useRemakeStore();
const creating = ref(false);

useHead({ title: "JLPT Flashcards" });

function onCreated() {
  creating.value = false;
  navigateTo("/remake");
}

function onKeyDown(event: KeyboardEvent) {
  if (!creating.value || event.key !== "Escape") return;
  creating.value = false;
}

onMounted(() => window.addEventListener("keydown", onKeyDown));
onBeforeUnmount(() => window.removeEventListener("keydown", onKeyDown));
</script>

<template>
  <div class="flex-stack min-h-dvh bg-[#111] text-[#eee]">
    <main class="flex-center flex-1 p-4">
      <div class="flex-stack w-full max-w-[420px] gap-4">
        <JButton label="Continue" :disabled="!remakeStore.game" @click="navigateTo('/remake')" />
        <JButton
          :theme="null"
          class="rounded-lg bg-[#333] p-2.5 font-normal text-[#eee] active:bg-[#444]"
          label="New game"
          @click="creating = true"
        />
        <SavegameList />
      </div>
    </main>
    <div v-if="creating" class="flex-center fixed inset-0 z-20 bg-black/60" @click.self="creating = false">
      <div class="w-[min(360px,calc(100vw-32px))] rounded-2xl bg-[#222] p-6">
        <NewGame @created="onCreated" />
      </div>
    </div>
  </div>
</template>
