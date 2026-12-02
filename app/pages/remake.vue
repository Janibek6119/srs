<script setup lang="ts">
const remakeStore = useRemakeStore();
const settings = reactive({ hardMode: false });
const font = ref<"small" | "medium" | "large">("medium");
const ttsLang = ref("ja-JP");
const chartOpen = ref(false);
const settingsOpen = ref(false);
const revealed = ref(true);
let revealTimer: ReturnType<typeof setTimeout> | null = null;
const ttsLangs = [
  { value: "ja-JP", label: "Japanese" },
  { value: "zh-CN", label: "Chinese (Mandarin)" },
  { value: "zh-HK", label: "Chinese (Cantonese)" },
] as const;

useHead({ title: "JLPT Flashcards" });

const hardMode = computed({
  get: () => remakeStore.game?.settings.hardMode ?? settings.hardMode,
  set: (value: boolean) => {
    settings.hardMode = value;
    if (remakeStore.game) {
      remakeStore.game.settings.hardMode = value;
      remakeStore.syncActive();
    }
  },
});

const hasCard = computed(() => remakeStore.game?.currentCardId !== undefined);
const rateDisabled = computed(() => hasCard.value && hardMode.value && !revealed.value);
const points = computed(() => {
  const game = remakeStore.game;
  if (!game) return [];
  return game.stats.historyCaptured.map((pool, i) => ({
    x: i + 1,
    pool,
    finalized: game.stats.historyFinished[i] ?? 0,
  }));
});
const poolTotal = computed(() => remakeStore.game?.deck.length ?? 0);
const originReview = computed(() => {
  const game = remakeStore.game;
  return !!game && hasCard.value && !game.settings.hardMode && game.currentCardLastSpaceIndex !== null;
});
const originText = computed(() => {
  const game = remakeStore.game;
  if (!game) return "";
  if (game.currentCardId === undefined) return "Готово";
  if (game.settings.hardMode) return "";
  if (game.currentCardLastSpaceIndex === null) return "Общий пул";
  const at = game.cardsAppointedTurn.get(game.currentCardId);
  if (at !== undefined && at > game.turn) return `Повторение · ещё ${at - game.turn}`;
  return "Повторение";
});
const counterText = computed(() => {
  const game = remakeStore.game;
  if (!game) return "0 · общий 0 · повтор 0 · финал 0";
  return `${game.turn} · общий ${game.randomPool.size} · повтор ${game.capturedPool.size} · финал ${game.finishedPool.size}`;
});
const stats = computed(() => {
  const game = remakeStore.game;
  if (!game) return [];
  return [
    { value: String(game.turn), label: "показано" },
    { value: String(game.randomPool.size), label: "общий" },
    { value: String(game.capturedPool.size), label: "повтор" },
    { value: String(game.finishedPool.size), label: "финал" },
  ];
});

const hint =
  "Тап или Tab — перевернуть. Пробел — хардмод. В хардмоде оценка через полсекунды после переворота. ← Bad, → Good. Числа — через сколько карточек вернуть. End — в финал.";

function savedFont(): "small" | "medium" | "large" {
  if (!import.meta.client) return "medium";
  const stored = localStorage.getItem("remake-font");
  return stored === "small" || stored === "large" ? stored : "medium";
}
function savedTtsLang() {
  if (!import.meta.client) return "ja-JP";
  const stored = localStorage.getItem("remake-tts-lang");
  return ttsLangs.some((lang) => lang.value === stored) ? stored! : "ja-JP";
}
font.value = savedFont();
ttsLang.value = savedTtsLang();
watch(font, (value) => localStorage.setItem("remake-font", value));
watch(ttsLang, (value) => localStorage.setItem("remake-tts-lang", value));

function clearRevealTimer() {
  if (revealTimer == null) return;
  clearTimeout(revealTimer);
  revealTimer = null;
}
function resetReveal() {
  clearRevealTimer();
  revealed.value = !hardMode.value;
}
watch(hardMode, resetReveal, { immediate: true });
watch(() => remakeStore.game?.currentCardId, resetReveal);

function onFlip(flipped: boolean) {
  clearRevealTimer();
  if (!hardMode.value || !flipped) return;
  const id = remakeStore.game?.currentCardId;
  revealTimer = setTimeout(() => {
    revealTimer = null;
    if (remakeStore.game?.currentCardId === id && hardMode.value) revealed.value = true;
  }, 500);
}

function onKeyDown(event: KeyboardEvent) {
  const tag = event.target instanceof HTMLElement ? event.target.tagName : "";
  if (tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA") return;
  if (chartOpen.value || settingsOpen.value) {
    if (event.key === "Escape") {
      chartOpen.value = false;
      settingsOpen.value = false;
    }
    event.stopImmediatePropagation();
    return;
  }
  if (event.repeat) return;
  if (event.key === " ") {
    event.preventDefault();
    hardMode.value = !hardMode.value;
  }
}

onMounted(() => {
  if (!remakeStore.game) navigateTo("/");
  window.addEventListener("keydown", onKeyDown);
});
onBeforeUnmount(() => {
  window.removeEventListener("keydown", onKeyDown);
  clearRevealTimer();
});
</script>

<template>
  <div class="flex-stack min-h-dvh bg-[#111] text-[#eee]">
    <header
      class="flex-stack items-start gap-2 px-4 py-3 sm:grid sm:grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)]
        sm:items-center"
    >
      <span v-if="remakeStore.game" class="max-w-full text-sm opacity-80 sm:truncate">{{ counterText }}</span>
      <label class="flex-stream cursor-pointer gap-1.5 text-sm select-none sm:justify-self-center">
        <input v-model="hardMode" class="m-0 cursor-pointer" type="checkbox" />
        Хардмод
      </label>
      <div class="flex-stream flex-wrap gap-1.5 sm:justify-end sm:justify-self-end">
        <JButton
          v-if="remakeStore.game"
          :theme="null"
          size="small"
          class="rounded-lg bg-[#333] px-2.5 py-1 font-normal text-[#eee] active:bg-[#444]"
          label="Progress"
          @click="chartOpen = true"
        />
        <JButton
          :theme="null"
          size="small"
          class="rounded-lg bg-[#333] px-2.5 py-1 font-normal text-[#eee] active:bg-[#444]"
          label="Main menu"
          @click="navigateTo('/')"
        />
        <JButton
          :theme="null"
          size="small"
          class="rounded-lg bg-[#333] px-2.5 py-1 font-normal text-[#eee] active:bg-[#444]"
          label="Settings"
          @click="settingsOpen = true"
        />
      </div>
    </header>
    <main class="flex-center flex-1 p-4">
      <div v-if="remakeStore.game" class="flex-stack w-full gap-2" :class="hasCard ? 'max-w-[480px]' : 'max-w-[720px]'">
        <div
          class="min-h-[1.2em] text-center text-[13px] tracking-[0.04em]"
          :class="originReview ? 'text-[#8fd3ff] opacity-100' : 'opacity-65'"
        >
          {{ originText }}
        </div>
        <RemakeCard
          v-if="remakeStore.game.currentCard"
          :key="remakeStore.game.currentCardId"
          :card="remakeStore.game.currentCard.card"
          :font="font"
          :tts-lang="ttsLang"
          @flip="onFlip"
        />
        <div v-else class="flex-stack w-full gap-4">
          <div class="grid grid-cols-[repeat(auto-fit,minmax(72px,1fr))] gap-2 text-center">
            <div v-for="stat in stats" :key="stat.label">
              <b class="block text-[22px] font-semibold">{{ stat.value }}</b>
              <span class="text-xs opacity-65">{{ stat.label }}</span>
            </div>
          </div>
          <ProgressChart :points="points" :shows="remakeStore.game.turn" :pool-total="poolTotal" tall />
        </div>
      </div>
    </main>
    <nav v-if="hasCard && remakeStore.game" class="flex-stack items-center gap-2 px-4 py-3">
      <RateArray
        :spaces="remakeStore.game.spaces"
        :highlight-index="remakeStore.game.currentCardLastSpaceIndex"
        :disabled="rateDisabled"
        @rate="remakeStore.play($event)"
      />
    </nav>
    <p v-if="hasCard" class="px-4 pb-4 text-center text-xs opacity-40">{{ hint }}</p>
    <div v-if="chartOpen" class="flex-center fixed inset-0 z-10 bg-black/60" @click.self="chartOpen = false">
      <div class="flex-stack w-[min(720px,calc(100vw-32px))] min-w-0 gap-4 rounded-2xl bg-[#222] p-6">
        <h2 class="text-xl font-semibold">Повтор</h2>
        <ProgressChart :points="points" :shows="remakeStore.game?.turn || 0" :pool-total="poolTotal" />
        <JButton
          :theme="null"
          class="rounded-lg bg-[#444] p-2.5 font-normal text-[#eee] active:bg-[#555]"
          label="Закрыть"
          @click="chartOpen = false"
        />
      </div>
    </div>
    <div v-if="settingsOpen" class="flex-center fixed inset-0 z-10 bg-black/60">
      <div class="flex-stack min-w-[280px] gap-4 rounded-2xl bg-[#222] p-6">
        <h2 class="text-xl font-semibold">Settings</h2>
        <label class="flex-stack gap-1.5 text-sm">
          Размер шрифта:
          <select v-model="font" class="rounded-lg bg-[#333] px-2 py-1 text-[#eee]">
            <option value="small">S</option>
            <option value="medium">M</option>
            <option value="large">L</option>
          </select>
        </label>
        <label class="flex-stack gap-1.5 text-sm">
          TTS language:
          <select v-model="ttsLang" class="rounded-lg bg-[#333] px-2 py-1 text-[#eee]">
            <option v-for="lang in ttsLangs" :key="lang.value" :value="lang.value">{{ lang.label }}</option>
          </select>
        </label>
        <JButton
          :theme="null"
          class="rounded-lg bg-[#444] p-2.5 font-normal text-[#eee] active:bg-[#555]"
          label="Сбросить прогресс"
          :disabled="!remakeStore.game"
          @click="remakeStore.resetGame"
        />
        <JButton
          :theme="null"
          class="rounded-lg bg-[#444] p-2.5 font-normal text-[#eee] active:bg-[#555]"
          label="Закрыть"
          @click="settingsOpen = false"
        />
      </div>
    </div>
  </div>
</template>
