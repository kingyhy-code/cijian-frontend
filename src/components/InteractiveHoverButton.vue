<template>
  <button
    class="hover-btn"
    :class="{ 'is-loading': loading }"
    :disabled="disabled || loading"
    :type="type"
    :style="{ width: block ? '100%' : undefined, height: size === 'lg' ? '48px' : '40px', fontSize: size === 'lg' ? '15px' : '14px' }"
    @click="$emit('click')"
  >
    <span class="btn-text-default">
      <slot name="icon" />
      <span>{{ loading ? loadingText : text }}</span>
    </span>
    <span class="btn-text-hover">
      <slot name="icon" />
      <span>{{ loading ? loadingText : text }}</span>
      <svg class="arrow" viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14"/><path d="m12 5 7 7-7 7"/></svg>
    </span>
  </button>
</template>

<script setup lang="ts">
withDefaults(defineProps<{
  text?: string
  loadingText?: string
  loading?: boolean
  disabled?: boolean
  type?: 'button' | 'submit' | 'reset'
  block?: boolean
  size?: 'default' | 'lg'
}>(), {
  text: 'Button',
  loadingText: 'Loading...',
  loading: false,
  disabled: false,
  type: 'button',
  block: false,
  size: 'default',
})

defineEmits<{ click: [] }>()
</script>

<style scoped>
.hover-btn {
  position: relative;
  cursor: pointer;
  overflow: hidden;
  border-radius: var(--radius-full);
  border: 1px solid var(--accent);
  background: var(--bg-card);
  padding: 0 24px;
  font-weight: 600;
  color: var(--accent);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  transition: border-color 0.15s;
}
.hover-btn:hover:not(:disabled) {
  border-color: var(--accent-hover);
}
.hover-btn:disabled {
  opacity: 0.6;
  cursor: not-allowed;
}

.btn-text-default,
.btn-text-hover {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  white-space: nowrap;
}

.btn-text-default {
  transition: all 0.3s;
}
.hover-btn:hover:not(:disabled) .btn-text-default {
  transform: translateX(48px);
  opacity: 0;
}

.btn-text-hover {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  background: var(--accent);
  color: var(--text-inverse);
  border-radius: var(--radius-full);
  opacity: 0;
  transition: all 0.3s;
}
.hover-btn:hover:not(:disabled) .btn-text-hover {
  opacity: 1;
}

.arrow {
  transition: transform 0.3s;
}
.hover-btn:hover:not(:disabled) .arrow {
  transform: translateX(2px);
}
</style>
