<template>
  <div class="relative w-full" :class="tall ? 'h-80' : 'h-[280px]'">
    <canvas ref="canvas" />
  </div>
</template>

<script setup lang="ts">
import type { Chart, TooltipItem } from "chart.js";
type ChartPoint = {
  x: number;
  pool: number;
  finalized: number;
};

const props = defineProps<{
  points: ChartPoint[];
  shows: number;
  poolTotal: number;
  tall?: boolean;
}>();

const canvas = useTemplateRef<HTMLCanvasElement>("canvas");
let chart: Chart | null = null;
let drawId = 0;

function destroy() {
  chart?.destroy();
  chart = null;
}

async function draw() {
  const el = canvas.value;
  if (!el) return;
  const id = ++drawId;
  const { Chart } = await import("chart.js/auto");
  if (id !== drawId || canvas.value !== el) return;
  destroy();
  const points = props.points;
  const peak = points.reduce((max, point) => Math.max(max, point.pool, point.finalized), 0);
  const yMax = Math.max(props.poolTotal, peak, 1);
  const xMax = Math.max(props.shows || 0, 1);
  const radius = points.length > 1 ? 0 : 3;
  const line = (label: string, color: string, key: "pool" | "finalized") => ({
    label,
    data: points.map((point) => ({ x: point.x, y: point[key] })),
    borderColor: color,
    backgroundColor: color,
    fill: false,
    tension: 0,
    borderWidth: 2,
    pointRadius: radius,
    pointHoverRadius: 4,
    pointBackgroundColor: color,
  });
  chart = new Chart(el, {
    type: "line",
    data: {
      datasets: [line("повтор + финал", "#8fd3ff", "pool"), line("финал", "#6dce8b", "finalized")],
    },
    options: {
      responsive: true,
      maintainAspectRatio: false,
      animation: false,
      plugins: {
        legend: { display: true, labels: { color: "#ccc", boxWidth: 12, boxHeight: 12 } },
        tooltip: {
          callbacks: {
            title: (items: TooltipItem<"line">[]) => String(items[0]?.parsed.x ?? ""),
            label: (item: TooltipItem<"line">) => `${item.dataset.label} ${item.parsed.y}`,
          },
        },
      },
      scales: {
        x: {
          type: "linear",
          min: 0,
          max: xMax,
          ticks: { color: "#aaa", maxTicksLimit: 8, precision: 0 },
          grid: { color: "rgba(255,255,255,0.08)" },
          border: { color: "rgba(255,255,255,0.16)" },
        },
        y: {
          min: 0,
          max: yMax,
          ticks: { color: "#aaa", precision: 0 },
          grid: { color: "rgba(255,255,255,0.08)" },
          border: { color: "rgba(255,255,255,0.16)" },
        },
      },
    },
  });
}

watch(
  () => [props.points, props.shows, props.poolTotal] as const,
  () => void draw(),
  { deep: true },
);
onMounted(() => void draw());
onBeforeUnmount(destroy);
</script>
