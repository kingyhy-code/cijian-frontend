import { defineStore } from 'pinia'
import { ref } from 'vue'

export const useAppStore = defineStore('app', () => {
  const sidebarCollapsed = ref(false)
  const themeColor = ref('#409EFF') // Element Plus 默认蓝

  function toggleSidebar() {
    sidebarCollapsed.value = !sidebarCollapsed.value
  }

  function setThemeColor(color: string) {
    themeColor.value = color
  }

  return {
    sidebarCollapsed,
    themeColor,
    toggleSidebar,
    setThemeColor,
  }
})
