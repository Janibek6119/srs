<script setup lang="ts">
import type { LucideIcon } from "@lucide/vue";
import { CheckCircle, Info, XCircle, X, AlertTriangle } from "@lucide/vue";
withDefaults(
  defineProps<{
    position?: "top-left" | "top" | "top-right" | "bottom-left" | "bottom" | "bottom-right";
  }>(),
  {
    position: "top-right",
  },
);

export type JToastMsg = {
  title?: string;
  text?: string;
  /** @default - inferred from `type` */
  icon?: LucideIcon | null;
  iconClass?: string;
  /** @default "success" */
  type?: "success" | "info" | "error" | "warning" | "neutral";
  /** @default true */
  closable?: boolean;
  /**
   * ms
   * @default Infinity
   */
  life?: number;
};

const toast = useToast();
const pinLeavingToast = (el: Element) => {
  const node = el as HTMLElement;
  const rect = node.getBoundingClientRect();
  node.style.position = "fixed";
  node.style.top = `${rect.top}px`;
  node.style.left = `${rect.left}px`;
  node.style.width = `${rect.width}px`;
  node.style.height = `${rect.height}px`;
  node.style.margin = "0";
};

const pickIcon = (msg: JToastMsg) => {
  if (msg.icon !== undefined) return msg.icon;
  if (msg.type === "success") return CheckCircle;
  if (msg.type === "info") return Info;
  if (msg.type === "error") return XCircle;
  if (msg.type === "warning") return AlertTriangle;
  if (msg.type === "neutral") return null;
  throw TypeError(`Invalid toast type: ${msg.type}`);
};
</script>

<template>
  <div
    id="j-toast__board"
    class="j-toast__board"
    :class="{
      'j-toast__board--top-left': position === 'top-left',
      'j-toast__board--top': position === 'top',
      'j-toast__board--top-right': position === 'top-right',
      'j-toast__board--bottom-left': position === 'bottom-left',
      'j-toast__board--bottom': position === 'bottom',
      'j-toast__board--bottom-right': position === 'bottom-right',
    }"
  >
    <TransitionGroup name="j-toast" tag="div" class="j-toast__messages" @before-leave="pinLeavingToast">
      <div
        v-for="[id, message] in toast.messages"
        :key="id"
        class="j-toast"
        :class="{
          'j-toast--success': message.type === 'success',
          'j-toast--info': message.type === 'info',
          'j-toast--error': message.type === 'error',
          'j-toast--warning': message.type === 'warning',
          'j-toast--neutral': message.type === 'neutral',
        }"
      >
        <div v-if="pickIcon(message)" class="j-toast__icon">
          <component :is="pickIcon(message)" class="j-toast__icon-icon" :class="message.iconClass" />
        </div>
        <div class="j-toast__content">
          <div v-if="message.title" class="j-toast__title">{{ message.title }}</div>
          <div v-if="message.text" class="j-toast__text">{{ message.text }}</div>
        </div>
        <JButton
          v-if="message.closable ?? true"
          class="j-toast__close"
          symmetric
          rounded
          theme="colorless"
          :icon="X"
          @click="toast.remove(id)"
        />
      </div>
    </TransitionGroup>
  </div>
</template>

<style lang="scss">
@layer components {
  .j-toast__board {
    position: fixed;
    top: 16px;
    right: 16px;
    .j-toast__messages {
      position: relative;
      display: flex;
      flex-direction: column;
      .j-toast {
        position: relative;
        &.j-toast--success {
          --toast-palette: var(--color-primary);
        }
        &.j-toast--info {
          --toast-palette: var(--color-info);
        }
        &.j-toast--error {
          --toast-palette: var(--color-error);
        }
        &.j-toast--warning {
          --toast-palette: var(--color-warning);
        }
        &.j-toast--neutral {
          --toast-palette: var(--color-background);
          --toast-foreground: color-mix(in srgb, var(--color-foreground) 70%, transparent);
        }
        --toast-background: color-mix(in srgb, var(--toast-palette) 20%, transparent);
        --toast-foreground: var(--toast-palette);
        width: 300px;
        background-color: var(--toast-background);
        backdrop-filter: blur(10px);
        border: 1px solid color-mix(in srgb, var(--toast-foreground) 60%, transparent);
        border-radius: 8px;
        display: flex;
        align-items: start;
        position: relative;
        gap: 8px;
        padding: 8px;
        margin-bottom: 8px;
        .j-toast__icon {
          flex-shrink: 0;
          padding-top: 2px;
          .j-toast__icon-icon {
            color: var(--toast-foreground);
            height: 16px;
            width: 16px;
          }
        }
        .j-toast__content {
          flex-grow: 1;
          padding-right: 18px;
          .j-toast__title {
            color: var(--toast-foreground);
            font-size: 14px;
            font-weight: 600;
            margin-bottom: 4px;
          }
          .j-toast__text {
            font-size: 12px;
            font-weight: 400;
          }
        }
        .j-toast__close {
          flex-shrink: 0;
          padding: 4px;
          position: absolute;
          right: 2px;
          top: 2px;
          .j-button__icon {
            color: var(--toast-foreground);
          }
        }
        &.j-toast-move {
          transition: transform 0.15s ease-out;
        }
        &.j-toast-enter-active,
        &.j-toast-leave-active {
          transition:
            transform 0.15s ease-out,
            opacity 0.15s ease-out;
        }
        &.j-toast-enter-from,
        &.j-toast-leave-to {
          opacity: 0;
          transform: translateY(-100%);
        }
        &.j-toast-leave-active {
          z-index: 1;
          pointer-events: none;
        }
      }
    }
  }
}
</style>
