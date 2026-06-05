<template>
  <div class="mascot" :class="[size]">
    <img src="/ai-mascot.png" :class="['mascot-img', size]" alt="" />
    <div class="mascot-label" v-if="size !== 'tiny'">{{ label }}</div>
    <div v-if="speech" class="speech">{{ speech }}</div>
  </div>
</template>

<script setup lang="ts">
import { computed } from 'vue'

const props = withDefaults(defineProps<{
  variant?: 'coach' | 'companion' | 'tutor'
  speech?: string
  size?: 'tiny' | 'small' | 'default'
}>(), { variant: 'tutor', size: 'default' })

const label = computed(() => {
  const m = { coach: '创作教练', companion: '阅读伴侣', tutor: '问字' }
  return m[props.variant] || ''
})
</script>

<style scoped>
.mascot {
  display: flex; flex-direction: column; align-items: center;
  user-select: none; gap: 6px;
}
.mascot-img { object-fit: contain; }
.mascot-img.default { width: 120px; height: 140px; }
.mascot-img.small { width: 80px; height: 93px; }
.mascot-img.tiny { width: 60px; height: 70px; }
.mascot-label {
  font-size: 13px; font-weight: 500; color: var(--text-secondary);
}
.speech {
  position: relative;
  background: var(--bg-card);
  border: 1px solid var(--border-color);
  border-radius: 8px;
  padding: 10px 16px;
  font-size: 14px;
  color: var(--text-secondary);
  max-width: 200px; text-align: center;
  line-height: 1.5;
}
.speech::before {
  content: ''; position: absolute; top: -8px; left: 50%; transform: translateX(-50%);
  border-left: 8px solid transparent; border-right: 8px solid transparent;
  border-bottom: 8px solid var(--border-color);
}
.speech::after {
  content: ''; position: absolute; top: -6px; left: 50%; transform: translateX(-50%);
  border-left: 7px solid transparent; border-right: 7px solid transparent;
  border-bottom: 7px solid var(--bg-card);
}
.mascot.tiny .speech { font-size: 11px; max-width: 130px; padding: 6px 10px; }
.mascot.small .speech { font-size: 12px; max-width: 160px; padding: 8px 12px; }
</style>
