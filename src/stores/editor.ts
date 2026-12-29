import { defineStore } from 'pinia'
import { ref } from 'vue'

export interface EditorDraft {
  title: string
  content: string
  summary: string
  coverUrl: string
  topicId: number | null
  tagNames: string[]
  isInspiration: number
  inspirationFrom: number | null
  inspirationFromTitle: string
  /** 草稿是否来自 AI 产出：发布页据此默认勾选「AI 辅助生成」标注 */
  aiAssisted: boolean
}

export const useEditorStore = defineStore('editor', () => {
  const draft = ref<EditorDraft>({
    title: '',
    content: '',
    summary: '',
    coverUrl: '',
    topicId: null,
    tagNames: [],
    isInspiration: 0,
    inspirationFrom: null,
    inspirationFromTitle: '',
    aiAssisted: false,
  })

  function setDraft(data: Partial<EditorDraft>) {
    Object.assign(draft.value, data)
  }

  function clearDraft() {
    draft.value = {
      title: '', content: '', summary: '', coverUrl: '',
      topicId: null, tagNames: [], isInspiration: 0, inspirationFrom: null, inspirationFromTitle: '',
      aiAssisted: false,
    }
  }

  return { draft, setDraft, clearDraft }
})
