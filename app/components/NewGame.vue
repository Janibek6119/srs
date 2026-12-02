<script setup lang="ts">
import { chineseDecks } from "~/assets/decks/zh";
import { japaneseDecks } from "~/assets/decks/jp";
import { cantoneseDecks } from "~/assets/decks/yue";

const SPACES = [10, 30, 50, 100, 200, 300, 400];
const languages = [
  { id: "ja", label: "Japanese", decks: japaneseDecks },
  { id: "zh", label: "Chinese", decks: chineseDecks },
  { id: "yue", label: "Cantonese", decks: cantoneseDecks },
] as const;
type Language = (typeof languages)[number];

const emit = defineEmits<{ created: [] }>();
const remakeStore = useRemakeStore();
const language = ref<Language>(languages[0]);
const gameName = ref<string>(languages[0].label);
const nameDirty = ref(false);
const picked = reactive<Record<string, boolean>>({});
const decks = computed(() => language.value.decks);
const canCreate = computed(() => decks.value.some((deck) => picked[deck.id]));

watch(language, (next) => {
  for (const id of Object.keys(picked)) picked[id] = false;
  if (!nameDirty.value) gameName.value = next.label;
});

function languageLabel(option: Language) {
  return option.label;
}

function createGame() {
  const selected = decks.value.filter((deck) => picked[deck.id]).map((deck) => deck.cards);
  if (selected.length === 0) return;
  remakeStore.createGame(gameName.value, selected, SPACES, { hardMode: false });
  emit("created");
}
</script>

<template>
  <form class="flex-stack gap-3" @submit.prevent="createGame">
    <h2 class="text-xl font-semibold">New game</h2>
    <label class="flex-stack gap-1.5 text-sm">
      Name
      <input
        v-model="gameName"
        class="rounded-lg bg-[#333] px-2 py-1 text-[#eee]"
        type="text"
        maxlength="80"
        @input="nameDirty = true"
      />
    </label>
    <div class="relative z-10">
      <JSelect v-model="language" label="Language" :options="languages" :option-label="languageLabel" />
    </div>
    <section class="flex-stack gap-2">
      <h3 class="text-sm font-semibold">{{ language.label }}</h3>
      <label v-for="deck in decks" :key="deck.id" class="flex-stream cursor-pointer gap-2 text-sm select-none">
        <input v-model="picked[deck.id]" class="m-0 cursor-pointer" type="checkbox" />
        {{ deck.label }}
        <span class="text-[#888]">{{ deck.cards.length }}</span>
      </label>
    </section>
    <JButton type="submit" label="Create" :disabled="!canCreate" />
  </form>
</template>
