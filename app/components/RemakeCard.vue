<template>
  <div
    class="aspect-3/4 w-full cursor-pointer select-none [-webkit-tap-highlight-color:transparent] perspective-[1000px]"
    @click="onCardClick"
  >
    <div
      class="relative size-full transition-transform duration-200 [-webkit-transform-style:preserve-3d] transform-3d"
      :class="{ 'transform-[rotateY(180deg)]': flipped }"
    >
      <div
        class="flex-center absolute inset-0 flex-col gap-3 rounded-2xl border-2 border-[#333] bg-[#222] p-6 text-center
          [-webkit-backface-visibility:hidden] backface-hidden"
        :class="sizeClass"
      >
        <span class="max-w-full cursor-text leading-[1.2] select-text">{{ card.word }}</span>
      </div>
      <div
        class="flex-center absolute inset-0 transform-[rotateY(180deg)] flex-col items-center justify-center gap-3
          rounded-2xl border-2 border-[#333] bg-[#222] p-6 text-center [-webkit-backface-visibility:hidden]
          backface-hidden"
        :class="sizeClass"
      >
        <button
          type="button"
          class="flex-center absolute top-3 right-3 size-9 rounded-full bg-[#333] text-[#eee] opacity-80
            transition-opacity hover:opacity-100 active:bg-[#444]"
          aria-label="Speak"
          @click.stop="speak"
        >
          <Volume2 class="size-4" />
        </button>
        <span class="max-w-full cursor-text leading-[1.2] select-text">{{ card.word }}</span>
        <span class="max-w-full text-[0.45em] leading-[1.2] text-[#8fd3ff]">{{ card.spell }}</span>
        <span class="max-w-full text-lg whitespace-pre-wrap text-[#ccc]">{{ card.meaning }}</span>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { Volume2 } from "@lucide/vue";

const props = defineProps<{
  card: Card;
  font: "small" | "large" | "medium";
  ttsLang: string;
}>();
const sizeClass = computed(() => {
  if (props.font === "small") return "text-[64px]";
  if (props.font === "large") return "text-[130px]";
  return "text-[96px]";
});
const emit = defineEmits<{ flip: [flipped: boolean] }>();
const flipped = ref(false);
watch(flipped, (value) => emit("flip", value));
function flip() {
  flipped.value = !flipped.value;
}
function onCardClick() {
  if (import.meta.client && window.getSelection()?.toString()) return;
  flip();
}
function speak() {
  if (!import.meta.client || !("speechSynthesis" in window)) return;
  speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(props.card.word);
  utterance.lang = props.ttsLang;
  const voices = speechSynthesis.getVoices();
  const match =
    voices.find((voice) => voice.lang === props.ttsLang) ??
    voices.find((voice) => voice.lang.toLowerCase().startsWith(props.ttsLang.slice(0, 2).toLowerCase()));
  if (match) utterance.voice = match;
  console.debug({ voices: voices.length, match: match?.name ?? null, lang: props.ttsLang });
  utterance.onstart = () => console.log("tts start");
  utterance.onend = () => console.log("tts end");
  utterance.onerror = (event) => console.error("tts error", event.error);
  setTimeout(() => speechSynthesis.speak(utterance), 0);
}
onBeforeUnmount(() => {
  if (import.meta.client && "speechSynthesis" in window) speechSynthesis.cancel();
});
useEventListener("keydown", (event) => {
  if (event.key !== "Tab" || event.repeat) return;
  const tag = event.target instanceof HTMLElement ? event.target.tagName : "";
  if (tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA") return;
  event.preventDefault();
  flip();
});
</script>
