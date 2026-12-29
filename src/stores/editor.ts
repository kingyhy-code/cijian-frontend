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
  })

  function setDraft(data: Partial<EditorDraft>) {
    Object.assign(draft.value, data)
  }

  function clearDraft() {
    draft.value = {
      title: '', content: '', summary: '', coverUrl: '',
      topicId: null, tagNames: [], isInspiration: 0, inspirationFrom: null, inspirationFromTitle: '',
    }
  }

  return { draft, setDraft, clearDraft }
})
