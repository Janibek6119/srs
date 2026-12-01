<script setup lang="ts">
const props = defineProps<{
  spaces: number[];
  highlightIndex: number | "end" | null;
  disabled?: boolean;
}>();
const emit = defineEmits<{
  (e: "rate", index: number | "end" | "bad" | "good"): void;
}>();
useEventListener("keydown", (e) => {
  if (props.disabled || e.repeat) return;
  const tag = e.target instanceof HTMLElement ? e.target.tagName : "";
  if (tag === "INPUT" || tag === "SELECT" || tag === "TEXTAREA") return;
  if (e.key === "ArrowLeft") {
    e.preventDefault();
    emit("rate", "bad");
  } else if (e.key === "ArrowRight") {
    e.preventDefault();
    emit("rate", "good");
  }
});
</script>

<template>
  <div class="flex-stack w-full max-w-[480px] gap-2">
    <div class="flex gap-2">
      <JButton
        :theme="null"
        class="flex-1 flex-col gap-0.5 rounded-[10px] bg-[#333] px-2 py-2.5 font-normal text-[#eee] active:bg-[#444]"
        :disabled="disabled"
        @click="$emit('rate', 'bad')"
      >
        <span>Bad</span>
        <kbd class="font-[inherit] text-[11px] opacity-45">←</kbd>
      </JButton>
      <JButton
        :theme="null"
        class="flex-1 flex-col gap-0.5 rounded-[10px] bg-[#333] px-2 py-2.5 font-normal text-[#eee] active:bg-[#444]"
        :disabled="disabled"
        @click="$emit('rate', 'good')"
      >
        <span>Good</span>
        <kbd class="font-[inherit] text-[11px] opacity-45">→</kbd>
      </JButton>
    </div>
    <div class="flex flex-wrap gap-2">
      <JButton
        v-for="(space, i) in spaces"
        :key="space"
        :theme="null"
        class="w-[calc(25%-6px)] flex-col gap-0.5 rounded-[10px] px-2 py-2.5 font-normal"
        :class="
          highlightIndex === i
            ? 'bg-[#8fd3ff]/14 text-[#e8f6ff]/95 ring-1 ring-[#8fd3ff]/55 ring-inset active:bg-[#8fd3ff]/24'
            : 'bg-[#333] text-[#eee] active:bg-[#444]'
        "
        :disabled="disabled"
        @click="$emit('rate', i)"
      >
        <span>{{ space }}</span>
      </JButton>
      <JButton
        :theme="null"
        class="w-[calc(25%-6px)] flex-col gap-0.5 rounded-[10px] px-2 py-2.5 font-normal"
        :class="
          highlightIndex === 'end'
            ? 'bg-[#8fd3ff]/14 text-[#e8f6ff]/95 ring-1 ring-[#8fd3ff]/55 ring-inset active:bg-[#8fd3ff]/24'
            : 'bg-[#333] text-[#eee] active:bg-[#444]'
        "
        :disabled="disabled"
        @click="$emit('rate', 'end')"
      >
        <span>End</span>
      </JButton>
    </div>
  </div>
</template>
