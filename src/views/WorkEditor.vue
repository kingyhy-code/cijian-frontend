<template>
  <div class="editor-shell" @click="closeContextMenu">
    <div class="editor-layout">
      <!-- ═══ 左侧：写作区（最大） ═══ -->
      <section class="panel panel--write">
        <header class="panel-topbar">
          <span class="icon-btn" title="返回" @click="handleCancel"><el-icon :size="18"><Back /></el-icon></span>
          <div class="panel-topbar-right">
            <el-button size="small" text @click="openVersions" class="draft-btn">历史版本</el-button>
            <el-button size="small" text @click="saveAsDraft" :loading="draftSaving" class="draft-btn">保存草稿</el-button>
            <span class="word-count">{{ charCount }} 字</span>
            <span class="icon-btn primary" title="下一步" @click="handleNext"><el-icon :size="18"><Right /></el-icon></span>
          </div>
        </header>
        <el-input v-model="form.title" placeholder="给你的作品起个名字…" size="large" class="title-input" />
        <div class="editor-area">
          <textarea
            ref="textareaRef"
            v-model="form.content"
            class="content-textarea"
            placeholder="开始创作..."
            @contextmenu.prevent="onContextMenu"
          />
        </div>
      </section>

      <!-- ═══ 右侧：统一侧边栏 ═══ -->
      <aside class="panel panel--sidebar" :class="{ open: sidebarOpen }">
        <!-- 面板头 -->
        <div class="coach-tabs">
          <span class="coach-tab active">
  <el-icon :size="15"><Edit /></el-icon>纠错<span v-if="corrections.length" class="coach-tab-badge">{{ corrections.length }}</span>
          </span>
          <span class="coach-tab-close" @click="sidebarOpen = false"><el-icon :size="18"><Close /></el-icon></span>
        </div>

        <!-- 纠错面板 -->
        <div class="coach-panel">
          <div v-if="!correctionOpen" class="coach-panel-off">实时纠错已关闭，<span class="coach-link" @click="correctionOpen = true">开启</span></div>
          <template v-else>
            <div class="corr-list">
              <div v-for="(c, i) in corrections" :key="i" class="corr-card" :class="`lv-${c.type}`" @click="scrollToIssue(c.start)">
                <div class="corr-head">
                  <span class="corr-badge" :class="`lv-${c.type}`">{{ levelLabel(c.type) }}</span>
                  <span class="corr-original">{{ c.original }}</span>
                </div>
                <div class="corr-suggestion" v-if="c.suggestion && c.suggestion !== c.original">{{ c.suggestion }}</div>
                <div class="corr-message">{{ c.message }}</div>
                <div class="corr-actions">
                  <el-button size="small" type="primary" text v-if="c.suggestion && c.suggestion !== c.original" @click.stop="acceptCorrection(i)">采纳</el-button>
                  <el-button size="small" text @click.stop="dismissCorrection(i)">忽略</el-button>
                </div>
              </div>
              <div class="corr-empty" v-if="!analyzing && !corrections.length">未检测到问题</div>
              <div class="corr-empty" v-if="analyzing"><span class="status-dot checking"></span> 分析中...</div>
            </div>
          </template>
        </div>
      </aside>
    </div>

    <!-- 右键菜单 -->
    <div class="ctx-menu" v-if="ctxMenu.visible" :style="{ top: ctxMenu.y + 'px', left: ctxMenu.x + 'px' }">
      <template v-if="ctxMenu.hasSelection">
        <span class="ctx-text">「{{ truncate(ctxMenu.text, 30) }}」</span>
        <el-button size="small" type="primary" @click.stop="showFloatInput('润色这段文字：', ctxMenu.text, 'medium')">润色</el-button>
        <el-button size="small" type="success" @click.stop="showFloatInput('扩写这段文字，增加细节和描写：', ctxMenu.text)">扩写</el-button>
        <el-button size="small" @click.stop="showFloatInput('缩写这段文字，保持核心意思：', ctxMenu.text)">缩写</el-button>
      </template>
      <template v-else>
        <el-button size="small" type="primary" @click.stop="doContinue">续写</el-button>
        <el-button size="small" type="success" @click.stop="showFloatInput('输入几个关键词，AI 为你生成创作灵感：', '')">灵感</el-button>
        <el-button size="small" @click.stop="showFloatInput('输入写作指令，AI 生成文本：', '')">文本生成</el-button>
      </template>
    </div>

    <!-- 浮动输入 -->
    <div class="float-input" v-if="floatInput.visible" :style="{ top: floatInput.y + 'px', left: floatInput.x + 'px' }">
      <div class="fi-head">{{ floatInput.label }}</div>
      <el-input v-model="floatInput.prompt" type="textarea" :rows="floatInput.rows || 2" placeholder="输入提示词，回车发送..." @keyup.enter="submitFloatInput" />
      <div class="fi-level" v-if="floatInput.polishLevel">
        <span class="fi-level-label">润色深度：</span>
        <el-radio-group v-model="floatInput.polishLevel" size="small">
          <el-radio-button value="light">轻修</el-radio-button>
          <el-radio-button value="medium">润色</el-radio-button>
          <el-radio-button value="heavy">重写</el-radio-button>
        </el-radio-group>
      </div>
      <div class="fi-actions">
        <span class="fi-cancel" @click="floatInput.visible = false">取消</span>
        <el-button size="small" type="primary" :loading="floatLoading" @click="submitFloatInput">生成</el-button>
      </div>
    </div>
  </div>

  <!-- 右下角浮动绵羊 -->
  <div class="coach-fab" @click="openSidebar" v-if="!sidebarOpen" title="打开写作助手">
    <img src="/ai-mascot.png" class="coach-fab-img" alt="写作助手" />
  </div>

  <!-- 草稿历史版本抽屉：第一稿 → 批注 → 第二稿 → 对比进步 -->
  <el-drawer v-model="versionsOpen" title="历史版本" size="560px">
    <div class="ver-toolbar">
      <el-button size="small" :loading="versionsLoading" @click="loadVersions">刷新</el-button>
      <el-button size="small" type="primary" plain :disabled="!selectedVersion" @click="toggleCompare">
        {{ compareOn ? '取消对比' : '与当前对比' }}
      </el-button>
    </div>
    <div v-if="!versions.length && !versionsLoading" class="ver-empty">
      暂无历史版本，点击「保存草稿」生成第 1 版
    </div>
    <div
      v-for="v in versions"
      :key="v.id"
      class="ver-row"
      :class="{ active: selectedVersion?.id === v.id }"
      @click="selectVersion(v)"
    >
      <div class="ver-head">
        <span class="ver-no">第 {{ v.version }} 版</span>
        <span class="ver-time">{{ formatDate(v.createdAt) }}</span>
        <span class="ver-chars">{{ charCountOf(v.content) }} 字</span>
      </div>
      <div class="ver-preview">{{ v.content.slice(0, 60) }}{{ v.content.length > 60 ? '…' : '' }}</div>
    </div>

    <template v-if="selectedVersion && !compareOn">
      <div class="ver-detail-head">
        <span>第 {{ selectedVersion.version }} 版全文</span>
        <el-button size="small" type="primary" plain @click="restoreVersion(selectedVersion)">恢复到编辑区</el-button>
      </div>
      <div class="ver-detail-body">{{ selectedVersion.content }}</div>
    </template>

    <template v-if="selectedVersion && compareOn">
      <div class="ver-compare-delta">字数变化：第 {{ selectedVersion.version }} 版 {{ charCountOf(selectedVersion.content) }} 字 → 当前 {{ charCount }} 字（{{ deltaText }}）</div>
      <div class="ver-compare">
        <div class="ver-compare-col">
          <div class="ver-compare-title">第 {{ selectedVersion.version }} 版</div>
          <div class="ver-compare-body">{{ selectedVersion.content }}</div>
        </div>
        <div class="ver-compare-col">
          <div class="ver-compare-title">当前编辑区</div>
          <div class="ver-compare-body">{{ form.content || '（当前为空）' }}</div>
        </div>
      </div>
    </template>
  </el-drawer>

</template>

<script setup lang="ts">
import { ref, reactive, computed, onMounted, watch, nextTick } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { getWorkById } from '@/api/content'
import { saveDraftVersion, listDraftVersions, type WritingDraft } from '@/api/draft'
import { analyzeCoach, inspireCoach, polishCoach } from '@/api/ai'
import { useEditorStore } from '@/stores/editor'
import { formatDate } from '@/utils/date'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Close, Back, Right, Edit } from '@element-plus/icons-vue'
import type { SuggestionItem } from '@/types'

const route = useRoute(); const router = useRouter(); const editorStore = useEditorStore()
const isEdit = !!route.params.id; const workId = Number(route.params.id) || 0
const form = reactive({ title: '', content: '' })
const draftSaving = ref(false)

/** 保存草稿 = 追加新版本（后端按 用户+标题 递增 version，旧版本不可变） */
async function saveAsDraft() {
  if (draftSaving.value) return
  if (!form.content.trim()) { ElMessage.warning('正文为空，无法保存'); return }
  draftSaving.value = true
  try {
    const r = await saveDraftVersion({ title: form.title, content: form.content })
    const v = r.data
    ElMessage.success(`已保存为第 ${v?.version ?? 1} 版`)
    if (versionsOpen.value) loadVersions()
  } catch (e: any) { ElMessage.error(e?.message || '保存失败') }
  finally { draftSaving.value = false }
}

// ═══ 历史版本（第一稿 → 批注 → 第二稿 → 对比进步） ═══
const versionsOpen = ref(false)
const versionsLoading = ref(false)
const versions = ref<WritingDraft[]>([])
const selectedVersion = ref<WritingDraft | null>(null)
const compareOn = ref(false)
function charCountOf(s: string) { return (s || '').replace(/\s/g, '').length }
const deltaText = computed(() => {
  if (!selectedVersion.value) return ''
  const delta = charCount.value - charCountOf(selectedVersion.value.content)
  return `${delta >= 0 ? '+' : ''}${delta} 字`
})
async function openVersions() {
  versionsOpen.value = true
  selectedVersion.value = null
  compareOn.value = false
  await loadVersions()
}
async function loadVersions() {
  versionsLoading.value = true
  try {
    const r = await listDraftVersions(form.title.trim() || '未命名草稿')
    versions.value = r.data || []
  } catch { versions.value = [] }
  finally { versionsLoading.value = false }
}
function selectVersion(v: WritingDraft) { selectedVersion.value = v; compareOn.value = false }
function toggleCompare() { if (selectedVersion.value) compareOn.value = !compareOn.value }
function restoreVersion(v: WritingDraft) {
  form.content = v.content
  ElMessage.success(`已恢复第 ${v.version} 版到编辑区（再次保存将生成新版本）`)
  versionsOpen.value = false
}

const charCount = computed(() => form.content.replace(/\s/g, '').length)
const correctionOpen = ref(true)

// ═══ 侧边栏 ═══
const sidebarOpen = ref(false)
function openSidebar() {
  sidebarOpen.value = true
}

// ═══ 实时纠正 ═══
const corrections = ref<{ original: string; suggestion: string; message: string; type: string; start: number; end: number }[]>([])
const analyzing = ref(false)
let debounceTimer: ReturnType<typeof setTimeout> | null = null
let analysisVersion = 0

watch(() => form.content, (val) => {
  if (justAccepted) { justAccepted = false; return }
  if (!val || val.length < 10) { corrections.value = []; return }
  if (debounceTimer) clearTimeout(debounceTimer)
  debounceTimer = setTimeout(async () => {
    const version = ++analysisVersion
    analyzing.value = true
    try {
      const r = await analyzeCoach({ text: val, levels: ['L1', 'L2', 'L3'] })
      if (version !== analysisVersion) return
      corrections.value = (r.data?.suggestions || []).map((s: SuggestionItem) => ({
        original: s.original, suggestion: s.replacement || '', message: s.message,
        type: s.level.toLowerCase(), start: s.start, end: s.end,
      }))
    } catch {} finally {
      if (version === analysisVersion) analyzing.value = false
    }
  }, 1500)
})

function levelLabel(type: string) {
  const map: Record<string, string> = { l1: '错别字', l2: '句式', l3: '用词', l4: 'AI' }
  return map[type] ?? type
}

let justAccepted = false
function acceptCorrection(idx: number) {
  const c = corrections.value[idx]
  if (!c || c.suggestion === c.original) return
  form.content = form.content.slice(0, c.start) + c.suggestion + form.content.slice(c.end)
  corrections.value.splice(idx, 1)
  justAccepted = true
}
function dismissCorrection(idx: number) {
  corrections.value.splice(idx, 1)
  justAccepted = true
}
function scrollToIssue(pos: number) {
  const ta = textareaRef.value; if (!ta) return
  ta.focus(); ta.setSelectionRange(pos, pos)
}

// ═══ 右键菜单 ═══
const ctxMenu = reactive({ visible: false, x: 0, y: 0, hasSelection: false, text: '' })
const floatInput = reactive({ visible: false, x: 0, y: 0, label: '', prompt: '', rows: 2, polishLevel: '' as string })
const floatLoading = ref(false)
const textareaRef = ref<HTMLTextAreaElement | null>(null)

function closeContextMenu() { ctxMenu.visible = false }
function truncate(s: string, n: number) { return s.length > n ? s.slice(0, n) + '…' : s }

function getSelection(): string {
  const ta = textareaRef.value; if (!ta) return ''
  return ta.value.substring(ta.selectionStart, ta.selectionEnd)
}
function onContextMenu(e: MouseEvent) {
  const text = getSelection()
  ctxMenu.hasSelection = !!text; ctxMenu.text = text
  ctxMenu.x = e.clientX; ctxMenu.y = e.clientY
  ctxMenu.visible = true; floatInput.visible = false
}
async function doContinue() {
  ctxMenu.visible = false
  const ctx = form.content.slice(-300) || '（空）'; floatLoading.value = true
  try {
    const r = await inspireCoach('请仅输出续写内容（不要重复已有文字），自然地接续：\n' + ctx, form.content.slice(-200), 'generate')
    let output = r.data?.results?.[0]?.content || ''
    const ctxEnd = ctx.slice(-20); const idx = output.indexOf(ctxEnd)
    if (idx !== -1) output = output.slice(idx + ctxEnd.length)
    if (!output.trim()) { ElMessage.warning('未生成内容'); return }
    // AI 生成内容显著标注（开题"帮而不代"）：插入前强制确认
    floatLoading.value = false
    try {
      await ElMessageBox.confirm('以下内容为 AI 生成，仅供创作参考，请修改后再使用。', 'AI 生成内容', { confirmButtonText: '插入正文', cancelButtonText: '放弃', type: 'warning' })
    } catch { return }
    floatLoading.value = true
    insertAtCursor(output.trim())
    ElMessage.success('已续写（AI 生成）')
  } catch { ElMessage.error('续写失败') } finally { floatLoading.value = false }
}
function showFloatInput(label: string, context: string, level = '') {
  ctxMenu.visible = false
  floatInput.label = label; floatInput.prompt = context ? (label + '\n' + context) : label
  floatInput.rows = 3; floatInput.polishLevel = level
  floatInput.x = ctxMenu.x; floatInput.y = ctxMenu.y; floatInput.visible = true
}
async function submitFloatInput() {
  const prompt = floatInput.prompt.trim(); if (!prompt) return; floatLoading.value = true
  try {
    let output = ''
    if (floatInput.polishLevel && ctxMenu.text) {
      const r = await polishCoach({ text: ctxMenu.text, level: floatInput.polishLevel })
      output = r.data?.polished || ''
    } else {
      const r = await inspireCoach(prompt, form.content, '')
      output = r.data?.results?.[0]?.content || ''
    }
    if (!output) { ElMessage.warning('未生成内容'); return }
    // AI 生成内容显著标注（开题"帮而不代"）：替换/插入前强制确认
    floatLoading.value = false
    floatInput.visible = false
    try {
      await ElMessageBox.confirm('以下内容为 AI 生成，仅供创作参考，请修改后再使用。', 'AI 生成内容', { confirmButtonText: floatInput.polishLevel ? '替换选中文本' : '插入正文', cancelButtonText: '放弃', type: 'warning' })
    } catch { return }
    floatLoading.value = true
    insertAtCursor(output)
    ElMessage.success('已生成（AI 生成）')
  } catch { ElMessage.error('生成失败') } finally { floatLoading.value = false; floatInput.visible = false }
}
function insertAtCursor(text: string) {
  const ta = textareaRef.value
  if (!ta) { form.content += text; return }
  const start = ta.selectionStart; const end = ta.selectionEnd
  form.content = form.content.substring(0, start) + text + form.content.substring(end)
  nextTick(() => { ta.selectionStart = ta.selectionEnd = start + text.length; ta.focus() })
}

// ═══ 生命周期 ═══
onMounted(() => {
  if (isEdit) { getWorkById(workId).then(w => { form.title = w.data.title; form.content = w.data.content }).catch(() => {}) }
  else {
    const inspFrom = route.query.inspirationFrom
    if (inspFrom) {
      editorStore.setDraft({ inspirationFrom: Number(inspFrom) })
    }
    try { const d = editorStore.draft; if (d.title || d.content) { form.title = d.title; form.content = d.content } } catch {}
  }
})
function handleCancel() {
  if (form.title || form.content) {
    ElMessageBox.confirm('内容尚未保存，确定离开？', '提示', { confirmButtonText: '离开', cancelButtonText: '继续编辑', type: 'warning' })
      .then(() => { editorStore.clearDraft(); router.back() }).catch(() => {})
  } else router.back()
}
function handleNext() {
  if (!form.title.trim() || !form.content.trim()) return ElMessage.warning('标题和正文不能为空')
  editorStore.setDraft({ title: form.title, content: form.content })
  if (isEdit) router.push({ name: 'PublishEditSettings', params: { id: String(workId) } })
  else router.push({ name: 'PublishSettings' })
}
</script>

<style scoped>
/* ═══ 布局 ═══ */
.editor-shell { height: calc(100vh - 64px); overflow: hidden; }
.editor-layout { display: flex; height: 100%; }

.panel { display: flex; flex-direction: column; overflow-y: auto; }
.panel--write { flex: 1; min-width: 0; padding: 24px 36px 36px; background: var(--bg-card); }

/* ── 写作区 ── */
.panel-topbar { display: flex; justify-content: space-between; align-items: center; margin-bottom: 18px; flex-shrink: 0; }
.panel-topbar-right { display: flex; align-items: center; gap: 12px; }
.word-count { font-size: 13px; color: var(--text-disabled); font-variant-numeric: tabular-nums; }

.icon-btn { display: flex; align-items: center; justify-content: center; width: 36px; height: 36px; border-radius: 8px; background: rgba(0,0,0,0.04); color: var(--text-secondary); cursor: pointer; transition: all 0.15s; }
.icon-btn:hover { background: rgba(0,0,0,0.08); color: var(--text-primary); }
.icon-btn.primary { background: var(--text-primary); color: #fff; }
.icon-btn.primary:hover { background: #333; }

.title-input { margin-bottom: 22px; flex-shrink: 0; }
.title-input :deep(.el-input__inner) { font-size: 24px; font-weight: 600; border: none; padding: 0; height: auto; line-height: 1.4; color: var(--text-primary); background: transparent; }
.title-input :deep(.el-input__wrapper) { background: transparent !important; border: none !important; box-shadow: none !important; padding: 0; }

.editor-area { flex: 1; }
.content-textarea {
  width: 100%; height: 100%; min-height: 55vh; border: none; outline: none; padding: 0;
  font-size: 17px; line-height: 2.1; font-family: inherit; resize: none;
  color: var(--text-primary); caret-color: var(--text-primary); background: transparent;
}
.content-textarea::placeholder { color: var(--text-disabled); }

/* ── 纠正区 ── */
.status-dot { width: 8px; height: 8px; border-radius: 50%; }
.status-dot.checking { background: #909399; animation: pulse 1s infinite; }
@keyframes pulse { 0%,100% { opacity: 1; } 50% { opacity: 0.3; } }
.status-count { font-size: 12px; font-weight: 600; padding: 1px 8px; border-radius: 10px; background: #fdf6ec; color: #E6A23C; }

.corr-list { flex: 1; overflow-y: auto; padding: 10px 12px; }
.corr-card { margin-bottom: 6px; padding: 8px 10px; border-radius: 4px; border-left: 3px solid transparent; background: #fff; cursor: pointer; transition: box-shadow 0.15s; }
.corr-card:hover { box-shadow: 0 1px 3px rgba(0,0,0,0.05); }
.corr-card.lv-l1 { border-left-color: #e53e3e; }
.corr-card.lv-l2 { border-left-color: #dd6b20; }
.corr-card.lv-l3 { border-left-color: #3182ce; }
.corr-card.lv-l4 { border-left-color: #805ad5; }

.corr-head { display: flex; align-items: baseline; gap: 5px; margin-bottom: 2px; }
.corr-badge { font-size: 10px; font-weight: 600; padding: 0 4px; border-radius: 3px; flex-shrink: 0; }
.corr-badge.lv-l1 { color: #e53e3e; background: #fff5f5; }
.corr-badge.lv-l2 { color: #dd6b20; background: #fffaf0; }
.corr-badge.lv-l3 { color: #3182ce; background: #ebf8ff; }
.corr-badge.lv-l4 { color: #805ad5; background: #faf5ff; }
.corr-original { font-size: 13px; font-weight: 500; color: var(--text-primary); font-family: var(--font-mono); }
.corr-suggestion { font-size: 11px; color: #2f855a; margin: 1px 0; padding-left: 2px; }
.corr-suggestion::before { content: '→ '; color: var(--text-disabled); }
.corr-message { font-size: 11px; color: var(--text-disabled); line-height: 1.4; margin-bottom: 3px; }
.corr-actions { display: flex; gap: 4px; }

.corr-empty { padding: 40px 16px; text-align: center; color: var(--text-disabled); font-size: 12px; }

/* ── 评估面板 ── */
.goals-panel { padding: 10px 12px; border-bottom: 1px solid var(--border-color); }
.goal-row { margin-bottom: 8px; }
.goal-row label { display: block; font-size: 11px; font-weight: 500; color: var(--text-secondary); margin-bottom: 3px; }
.goal-progress { display: flex; justify-content: space-between; font-size: 11px; color: var(--text-disabled); margin: 6px 0 3px; }
.goal-minibar { height: 3px; border-radius: 2px; background: #e8e8e8; overflow: hidden; }
.goal-minibar-fill { height: 100%; border-radius: 2px; background: var(--text-primary); transition: width 0.3s; }

/* 评估主体 */
.eval-body { flex: 1; display: flex; flex-direction: column; align-items: center; padding: 16px 12px; overflow-y: auto; }

/* 总分圆环 */
.eval-overall { margin-bottom: 14px; }
.score-ring {
  width: 72px; height: 72px; border-radius: 50%; border: 3px solid;
  display: flex; flex-direction: column; align-items: center; justify-content: center;
}
.score-ring.high { border-color: #38a169; background: #f0fff4; }
.score-ring.mid { border-color: #d69e2e; background: #fffff0; }
.score-ring.low { border-color: #e53e3e; background: #fff5f5; }
.score-ring.empty { border-color: #e0e0e0; background: #fafafa; }
.score-num { font-size: 22px; font-weight: 700; line-height: 1; color: var(--text-primary); }
.score-ring.empty .score-num { color: var(--text-disabled); }
.score-label { font-size: 10px; color: var(--text-disabled); margin-top: 1px; }

/* 维度分解 */
.eval-breakdown { width: 100%; }
.eval-dim { margin-bottom: 8px; }
.eval-dim-head { display: flex; justify-content: space-between; align-items: center; font-size: 11px; color: var(--text-primary); margin-bottom: 2px; }
.eval-dim-score { font-size: 14px; font-weight: 700; }
.eval-dim-score.high { color: #38a169; } .eval-dim-score.mid { color: #d69e2e; } .eval-dim-score.low { color: #e53e3e; }
.eval-dim-bar { height: 3px; border-radius: 2px; background: #e8e8e8; overflow: hidden; margin-bottom: 2px; }
.eval-dim-fill { height: 100%; border-radius: 2px; transition: width 0.5s; }
.eval-dim-fill.high { background: #38a169; } .eval-dim-fill.mid { background: #d69e2e; } .eval-dim-fill.low { background: #e53e3e; }
.eval-dim-comment { font-size: 10px; color: var(--text-disabled); line-height: 1.4; }

.eval-note { margin-top: 6px; padding: 6px 8px; font-size: 10px; line-height: 1.5; border-radius: 4px; background: #f0fff4; color: var(--text-secondary); }
.eval-note--imp { background: #fffff0; }
.eval-note-icon { font-size: 9px; margin-right: 1px; }

.eval-btn { width: 100%; margin-top: 12px; font-size: 12px; flex-shrink: 0; }

/* ── 右键菜单 + 浮动输入 ── */
.ctx-menu {
  position: fixed; z-index: 4000; background: var(--bg-card); border: 1px solid var(--border-color);
  border-radius: 8px; padding: 8px 12px; box-shadow: 0 4px 20px rgba(0,0,0,0.10);
  display: flex; align-items: center; gap: 8px; font-size: 13px; max-width: 540px;
}
.ctx-text { color: var(--text-secondary); max-width: 160px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.float-input {
  position: fixed; z-index: 5000; background: var(--bg-card); border: 1px solid var(--border-color);
  border-radius: 12px; padding: 16px; width: 420px; box-shadow: 0 4px 20px rgba(0,0,0,0.10);
}
.fi-head { font-size: 13px; color: var(--text-primary); margin-bottom: 8px; font-weight: 500; }
.fi-level { display: flex; align-items: center; gap: 8px; margin: 8px 0; }
.fi-level-label { font-size: 12px; color: var(--text-secondary); white-space: nowrap; }
.fi-actions { display: flex; justify-content: flex-end; align-items: center; gap: 12px; margin-top: 8px; }
.fi-cancel { font-size: 12px; color: var(--text-disabled); cursor: pointer; }
.fi-cancel:hover { color: var(--text-primary); }

/* ── 写作教练浮动按钮 ── */
.coach-fab {
  position: fixed; bottom: 28px; right: 28px; z-index: 2000;
  background: transparent; border: none; cursor: pointer;
  transition: transform 0.2s ease;
}
.coach-fab:hover { transform: scale(1.08); }
.coach-fab-img { width: 100px; height: 100px; object-fit: contain; opacity: 0.92; }
.coach-fab:hover .coach-fab-img { opacity: 1; }

/* ── 统一侧边栏（同层，推开写作区）── */
.panel--sidebar {
  width: 0; flex-shrink: 0; overflow: hidden;
  background: #fafaf8; border-left: 1px solid transparent;
  display: flex; flex-direction: column;
  transition: width 0.25s ease;
}
.panel--sidebar.open {
  width: 380px; border-left-color: var(--border-color);
}

/* ── tab 栏（模仿首页导航）── */
.coach-tabs {
  display: flex; align-items: center; gap: 4px;
  padding: 8px 16px; border-bottom: 1px solid var(--border-color); flex-shrink: 0;
  background: var(--bg-card);
}
.coach-tab {
  padding: 8px 16px; border-radius: var(--radius-sm); font-size: 15px;
  color: var(--text-secondary); cursor: pointer;
  display: flex; align-items: center; gap: 5px;
  transition: color 0.1s, background 0.1s; white-space: nowrap;
}
.coach-tab:hover { color: var(--text-primary); background: rgba(0,0,0,0.03); }
.coach-tab.active { color: var(--text-primary); font-weight: 500; }
.coach-tab :deep(.mascot) { transform: scale(0.4); margin-right: 1px; }
.coach-tab--ai { padding: 2px 12px; }
.coach-ai-logo { height: 32px; width: auto; object-fit: contain; }
.coach-tab-badge {
  font-size: 11px; font-weight: 600; min-width: 16px; height: 16px; line-height: 16px;
  text-align: center; border-radius: 8px; padding: 0 5px; margin-left: 2px;
  background: var(--accent-amber); color: #fff;
}
.coach-tab-close {
  margin-left: auto; cursor: pointer; color: var(--text-disabled);
  padding: 4px; border-radius: var(--radius-sm); transition: color 0.1s, background 0.1s;
}
.coach-tab-close:hover { color: var(--text-primary); background: rgba(0,0,0,0.04); }

/* ── 面板通用 ── */
.coach-panel { flex: 1; overflow-y: auto; display: flex; flex-direction: column; }
.coach-panel--chat { overflow: hidden; }
.coach-panel-off {
  padding: 48px 24px; text-align: center; font-size: 14px; color: var(--text-disabled); line-height: 1.8;
}
.coach-link { color: #6366f1; cursor: pointer; font-weight: 500; }
.coach-link:hover { text-decoration: underline; }

/* ── 纠错面板 ── */
.corr-list { flex: 1; overflow-y: auto; padding: 8px; }
.corr-empty {
  padding: 48px 16px; text-align: center; color: var(--text-disabled); font-size: 14px;
}
.corr-empty .status-dot { display: inline-block; vertical-align: middle; margin-right: 6px; }

/* ── 评估面板 ── */
.goals-row { padding: 10px 14px 0; }
.goals-toggle { font-size: 12px; color: var(--text-disabled); cursor: pointer; padding: 2px 8px; border-radius: 4px; transition: all 0.15s; }
.goals-toggle:hover { color: var(--text-primary); background: rgba(0,0,0,0.03); }
.goals-panel { padding: 10px 14px; border-bottom: 1px solid var(--border-color); }

.eval-body { flex: 1; display: flex; flex-direction: column; align-items: center; padding: 20px 14px; overflow-y: auto; }
.eval-overall { margin-bottom: 16px; }
.eval-dim-suggestion {
  font-size: 12px; color: #059669; margin-top: 4px; padding: 4px 8px;
  background: #ecfdf5; border-radius: 4px; line-height: 1.5;
}

/* ── AI 对话面板 ── */
.coach-chat-msgs { flex: 1; overflow-y: auto; padding: 14px; display: flex; flex-direction: column; gap: 8px; }
.coach-empty { text-align: center; padding: 48px 20px; }

.coach-msg { max-width: 90%; }
.coach-msg.user { align-self: flex-end; }
.coach-msg.user .coach-msg-content {
  background: #ede9fe; border-radius: 16px 16px 4px 16px;
  color: #4c1d95; padding: 10px 14px; font-size: 14px; line-height: 1.6;
}
.coach-msg.assistant .coach-msg-content {
  background: #fff; border-radius: 16px 16px 16px 4px;
  color: var(--text-secondary); padding: 10px 14px; font-size: 14px;
  line-height: 1.7; white-space: pre-wrap;
  box-shadow: 0 1px 2px rgba(0,0,0,0.04);
}
.coach-msg-content.typing { color: var(--text-disabled); font-style: italic; }

.coach-chat-input {
  display: flex; gap: 10px; padding: 14px 16px;
  border-top: 1px solid var(--border-color); flex-shrink: 0; background: #fff;
}
.coach-chat-input .el-input { flex: 1; }
.coach-chat-input :deep(.el-input__inner) { border-radius: 10px; height: 40px; font-size: 15px; }
.coach-chat-input :deep(.el-button) { height: 40px; padding: 0 20px; font-size: 14px; }

/* ── 历史版本抽屉 ── */
.ver-toolbar { display: flex; gap: 8px; margin-bottom: 12px; }
.ver-empty { padding: 32px 0; text-align: center; color: var(--text-disabled); font-size: 13px; }
.ver-row {
  padding: 10px 12px; border: 1px solid var(--border-color); border-radius: 8px;
  margin-bottom: 8px; cursor: pointer; transition: all 0.15s;
}
.ver-row:hover { border-color: var(--text-secondary); }
.ver-row.active { border-color: var(--text-primary); background: rgba(0,0,0,0.02); }
.ver-head { display: flex; align-items: center; gap: 10px; font-size: 13px; }
.ver-no { font-weight: 600; color: var(--text-primary); }
.ver-time { color: var(--text-disabled); font-size: 12px; }
.ver-chars { margin-left: auto; color: var(--text-disabled); font-size: 12px; }
.ver-preview { margin-top: 4px; font-size: 12px; color: var(--text-secondary); overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }
.ver-detail-head { display: flex; align-items: center; justify-content: space-between; margin: 16px 0 8px; font-size: 14px; font-weight: 600; color: var(--text-primary); }
.ver-detail-body {
  padding: 12px; border-radius: 8px; background: var(--bg-page); font-size: 13px; line-height: 1.8;
  color: var(--text-secondary); white-space: pre-wrap; word-break: break-word; max-height: 40vh; overflow-y: auto;
}
.ver-compare-delta { margin: 14px 0 8px; font-size: 13px; font-weight: 600; color: var(--text-primary); }
.ver-compare { display: flex; gap: 10px; }
.ver-compare-col { flex: 1; min-width: 0; }
.ver-compare-title { font-size: 12px; color: var(--text-disabled); margin-bottom: 4px; }
.ver-compare-body {
  padding: 10px; border-radius: 8px; background: var(--bg-page); font-size: 12px; line-height: 1.8;
  color: var(--text-secondary); white-space: pre-wrap; word-break: break-word; max-height: 42vh; overflow-y: auto;
}
</style>
