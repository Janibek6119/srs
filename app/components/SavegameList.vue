<script setup lang="ts">
import { Download, Trash2 } from "@lucide/vue";

const remakeStore = useRemakeStore();
const toast = useToast();
const importInput = useTemplateRef<HTMLInputElement>("importInput");

function downloadJson(filename: string, data: unknown) {
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.hidden = true;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function exportSave(save: { name: string; game: unknown }) {
  const filename = `${save.name.replace(/[\\/:*?"<>|]+/g, " ").trim() || "Game"}.json`;
  downloadJson(filename, { name: save.name, game: save.game });
}

function openSave(id: string) {
  remakeStore.openSave(id);
  navigateTo("/remake");
}

function openImport() {
  const input = importInput.value;
  if (!input) return;
  input.value = "";
  input.click();
}

function onImportFile(event: Event) {
  const input = event.target;
  if (!(input instanceof HTMLInputElement)) return;
  const file = input.files?.[0];
  input.blur();
  if (!file) return;
  const reader = new FileReader();
  reader.onload = () => {
    try {
      remakeStore.importSave(JSON.parse(String(reader.result ?? "")));
    } catch {
      toast.add({ type: "error", title: "Не удалось прочитать сохранение", life: 4000 });
    }
  };
  reader.readAsText(file);
}
</script>

<template>
  <div class="flex-stack gap-4">
    <JButton
      :theme="null"
      class="rounded-lg bg-[#333] p-2.5 font-normal text-[#eee] active:bg-[#444]"
      label="Import"
      @click="openImport"
    />
    <input ref="importInput" class="hidden" type="file" accept="application/json,.json" @change="onImportFile" />
    <div class="flex-stack gap-2">
      <div
        v-for="save in remakeStore.saves"
        :key="save.id"
        class="flex-stream gap-2 rounded-lg p-1"
        :class="
          save.id === remakeStore.activeSaveId ? 'shadow-[0_0_16px_rgba(109,206,139,0.45)] ring-2 ring-[#6dce8b]' : ''
        "
      >
        <JButton
          :theme="null"
          class="min-w-0 flex-1 justify-start overflow-hidden rounded-lg bg-[#222] px-3 py-2 font-normal text-[#eee]
            active:bg-[#333]"
          @click="openSave(save.id)"
        >
          <span class="truncate">{{ save.name }}</span>
        </JButton>
        <JButton
          :theme="null"
          size="small"
          :icon="Trash2"
          class="rounded-lg bg-[#333] p-2 text-[#eee] active:bg-[#444]"
          title="Delete"
          aria-label="Delete"
          @click="remakeStore.deleteSave(save.id)"
        />
        <JButton
          :theme="null"
          size="small"
          :icon="Download"
          class="rounded-lg bg-[#333] p-2 text-[#eee] active:bg-[#444]"
          title="Export"
          aria-label="Export"
          @click="exportSave(save)"
        />
      </div>
    </div>
  </div>
</template>
