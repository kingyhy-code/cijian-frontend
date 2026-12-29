<template>
  <div class="editor-shell" @click="closeContextMenu">
    <div class="editor-layout">
      <!-- ═══ 左侧：写作区（最大） ═══ -->
      <section class="panel panel--write">
        <header class="panel-topbar">
          <span class="icon-btn" title="返回" @click="handleCancel"><el-icon :size="18"><Back /></el-icon></span>
          <div class="panel-topbar-right">
            <el-button size="small" text @click="diagnoseWork" :loading="diagnosing" class="draft-btn">AI 诊断</el-button>
            <el-button size="small" text @click="openVersions" class="draft-btn">历史版本</el-button>
            <el-button size="small" text @click="saveAsDraft" :loading="draftSaving" class="draft-btn">保存草稿</el-button>
            <span class="word-count">{{ charCount }} 字</span>
            <span class="icon-btn primary" title="下一步" @click="handleNext"><el-icon :size="18"><Right /></el-icon></span>
          </div>
        </header>
        <!-- AI 诊断分阶段进度：长文耗时较长，明确告诉用户进行到哪一步，避免只有按钮转圈 -->
        <div v-if="diagnosing" class="diag-progress">
          <span class="diag-progress-spinner" />
          <div class="diag-progress-body">
            <span class="diag-progress-text">{{ diagPhase }}</span>
            <span class="diag-progress-hint">长文约需 20~40 秒，诊断期间可以继续读改</span>
          </div>
          <span class="diag-progress-step">{{ diagStep }}/{{ DIAG_PHASES.length }}</span>
        </div>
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

        <!-- 诊断建议：从学习中心「据此重写」进来时，四维改进建议常驻在侧栏，边改边对照 -->
        <div v-if="diagnosisTips" class="diag-tips">
          <div class="diag-head">
            <span>
              诊断建议 · {{ diagnosisTips.overallScore }} 分
              <em v-if="lastScore != null" class="diag-delta">
                （上次 {{ lastScore }}，{{ diagnosisTips.overallScore >= lastScore ? '↑ 有进步' : '↓ 退步了' }}）
              </em>
            </span>
            <span class="diag-close" @click="diagnosisTips = null">收起</span>
          </div>
          <p class="diag-summary">{{ diagnosisTips.summary }}</p>
          <ul class="diag-list">
            <li v-for="(s, i) in diagSuggestions" :key="i">{{ s }}</li>
          </ul>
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
import { ref, reactive, computed, onMounted, onBeforeUnmount, watch, nextTick } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { saveDraftVersion, listDraftVersions, getDraftVersion, type WritingDraft } from '@/api/draft'
import { analyzeCoach, inspireCoach, polishCoach } from '@/api/ai'
import { getDiagnosisDetail, type DiagnosisReport } from '@/api/study'
import { submitCorrectFile, waitTask } from '@/api/agent'
import { useEditorStore } from '@/stores/editor'
import { formatDate } from '@/utils/date'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Close, Back, Right, Edit } from '@element-plus/icons-vue'
import type { SuggestionItem } from '@/types'

const route = useRoute(); const router = useRouter(); const editorStore = useEditorStore()
const form = reactive({ title: '', content: '' })
const draftSaving = ref(false)

/** 「据此重写」带过来的诊断报告；null 表示不是从诊断进入 */
const diagnosisTips = ref<DiagnosisReport | null>(null)
/** 上一次诊断的综合分：二次诊断时用来展示「上次 62 → 这次 78」的闭环进步 */
const lastScore = ref<number | null>(null)
const diagnosing = ref(false)

/** 诊断分阶段进度：后端是异步任务且不回报百分比，按经过时间推进文案，给出可感知的阶段反馈 */
const DIAG_PHASES = ['正在通读全文…', '正在诊断四维能力（词汇/句式/谋篇/语言风格）…', '正在整理改进建议…']
const diagStep = ref(0)
const diagPhase = ref('')
let diagTimer: ReturnType<typeof setInterval> | null = null
function startDiagPhase() {
  stopDiagPhase()
  diagStep.value = 1
  diagPhase.value = DIAG_PHASES[0]
  diagTimer = setInterval(() => {
    if (diagStep.value >= DIAG_PHASES.length) return
    diagStep.value += 1
    diagPhase.value = DIAG_PHASES[diagStep.value - 1]
  }, 8000)
}
function stopDiagPhase() {
  if (diagTimer) { clearInterval(diagTimer); diagTimer = null }
  diagStep.value = 0
  diagPhase.value = ''
}
const DIAG_DIM_LABELS: Record<string, string> = {
  vocabulary: '词汇', sentence: '句式', structure: '谋篇', style: '语言风格',
}
/** 四维建议压成一条清单（每维取前 2 条，避免侧栏过长） */
const diagSuggestions = computed(() => {
  const d = diagnosisTips.value?.dims
  if (!d) return []
  return Object.entries(DIAG_DIM_LABELS).flatMap(([key, label]) =>
    (d[key as keyof typeof d]?.suggestions ?? []).slice(0, 2).map((s) => `${label}：${s}`),
  )
})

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

/**
 * AI 诊断闭环：正文 → 四维诊断 → 侧栏建议 → 改 → 再诊断看分数变化。
 * 复用已有的文件批改异步任务（把正文包成 txt 上传），不新增后端链路。
 */
async function diagnoseWork() {
  const content = form.content.trim()
  if (!content) return ElMessage.warning('正文还是空的，先写点什么')
  if (content.length < 100) return ElMessage.warning('正文不足 100 字，诊断结果参考价值有限，先写长一点')
  if (diagnosing.value) return
  diagnosing.value = true
  startDiagPhase()
  const prevScore = diagnosisTips.value?.overallScore ?? null
  try {
    const file = new File([content], `${form.title.trim() || '未命名作品'}.txt`, { type: 'text/plain' })
    const r = await submitCorrectFile(file)
    const task = await waitTask(r.data.taskId)
    let diagnosisId = 0
    try { diagnosisId = Number(JSON.parse(task.result || '{}').diagnosisId ?? 0) } catch { /* 解析失败按无 id 处理 */ }
    if (!diagnosisId) throw new Error('诊断完成但没拿到报告')
    const d = await getDiagnosisDetail(diagnosisId)
    lastScore.value = prevScore
    diagnosisTips.value = d.data ?? null
    sidebarOpen.value = true
    ElMessage.success('诊断完成，右侧是本篇的改进建议')
  } catch (e: any) {
    ElMessage.error(e?.message || '诊断失败，请稍后重试')
  } finally {
    stopDiagPhase()
    diagnosing.value = false
  }
}

// ═══ 生命周期 ═══
onMounted(async () => {
  const draftId = route.query.draftId
  if (draftId) {
    try {
      const r = await getDraftVersion(Number(draftId))
      if (r.data) { form.title = r.data.title || ''; form.content = r.data.content || '' }
    } catch {}
  } else {
    const inspFrom = route.query.inspirationFrom
    if (inspFrom) editorStore.setDraft({ inspirationFrom: Number(inspFrom) })
    try { const d = editorStore.draft; if (d.title || d.content) { form.title = d.title; form.content = d.content } } catch {}
  }
  // 学习中心「据此重写」：把诊断建议挂到侧栏，打开面板让用户对着改
  const fromDiagnosis = route.query.fromDiagnosis
  if (fromDiagnosis) {
    try {
      const r = await getDiagnosisDetail(Number(fromDiagnosis))
      diagnosisTips.value = r.data ?? null
      if (diagnosisTips.value) sidebarOpen.value = true
    } catch { /* 报告读取失败不影响正常写作 */ }
  }
})
// 诊断中途离开页面时清掉阶段定时器，避免回调继续跑
onBeforeUnmount(stopDiagPhase)
function handleCancel() {
  if (form.title || form.content) {
    ElMessageBox.confirm('内容尚未保存，确定离开？', '提示', { confirmButtonText: '离开', cancelButtonText: '继续编辑', type: 'warning' })
      .then(() => { editorStore.clearDraft(); router.back() }).catch(() => {})
  } else router.back()
}
function handleNext() {
  if (!form.title.trim() || !form.content.trim()) return ElMessage.warning('标题和正文不能为空')
  editorStore.setDraft({ title: form.title, content: form.content })
  router.push({ name: 'PublishSettings' })
}
</script>

<style scoped>
/* ═══ 布局 ═══ */
.editor-shell { height: calc(100vh - var(--topbar-h)); overflow: hidden; }
.editor-layout { display: flex; height: 100%; }

.panel { display: flex; flex-direction: column; overflow-y: auto; }
.panel--write { flex: 1; min-width: 0; padding: 24px 36px 36px; background: var(--bg-card); }

/* ── 写作区 ── */
.panel-topbar { display: flex; justify-content: space-between; align-items: center; margin-bottom: 18px; flex-shrink: 0; }
.panel-topbar-right { display: flex; align-items: center; gap: 12px; }
.word-count { font-size: var(--fs-sm); color: var(--text-disabled); font-variant-numeric: tabular-nums; }

.icon-btn {
  display: flex; align-items: center; justify-content: center;
  width: 36px; height: 36px; border-radius: var(--radius-sm);
  background: var(--bg-subtle); color: var(--text-secondary); cursor: pointer;
  transition: background 0.15s, color 0.15s;
}
.icon-btn:hover { background: var(--border-color); color: var(--text-primary); }
.icon-btn.primary { background: var(--accent); color: var(--text-inverse); }
.icon-btn.primary:hover { background: var(--accent-hover); }

/* ── AI 诊断分阶段进度 ── */
.diag-progress {
  display: flex; align-items: center; gap: 10px; flex-shrink: 0;
  margin-bottom: 16px; padding: 10px 12px; border-radius: var(--radius-sm);
  background: var(--bg-subtle); border: 1px solid var(--border-color);
}
.diag-progress-spinner {
  width: 12px; height: 12px; border-radius: 50%; flex-shrink: 0;
  border: 2px solid var(--border-color); border-top-color: var(--accent);
  animation: diag-spin 0.8s linear infinite;
}
@keyframes diag-spin { to { transform: rotate(360deg); } }
.diag-progress-body { display: flex; flex-direction: column; gap: 2px; min-width: 0; }
.diag-progress-text { font-size: var(--fs-xs); color: var(--text-primary); }
.diag-progress-hint { font-size: var(--fs-xs); color: var(--text-disabled); }
.diag-progress-step { margin-left: auto; font-size: var(--fs-xs); color: var(--text-secondary); flex-shrink: 0; }

.title-input { margin-bottom: 22px; flex-shrink: 0; }.title-input :deep(.el-input__inner) {
  font-family: var(--font-serif); font-size: 26px; font-weight: 600;
  border: none; padding: 0; height: auto; line-height: 1.4;
  color: var(--text-primary); background: transparent;
}
.title-input :deep(.el-input__wrapper) {
  background: transparent !important; border: none !important;
  box-shadow: none !important; padding: 0;
}

.editor-area { flex: 1; }
.content-textarea {
  width: 100%; height: 100%; min-height: 55vh; border: none; outline: none; padding: 0;
  font-size: var(--fs-md); line-height: 2.1; font-family: inherit; resize: none;
  color: var(--text-primary); caret-color: var(--accent); background: transparent;
}
.content-textarea::placeholder { color: var(--text-disabled); }

/* ── 纠错面板 ── */
.status-dot {
  display: inline-block; vertical-align: middle; margin-right: 6px;
  width: 8px; height: 8px; border-radius: 50%;
}
.status-dot.checking { background: var(--accent-amber); animation: pulse 1s infinite; }
@keyframes pulse { 0%, 100% { opacity: 1; } 50% { opacity: 0.3; } }

.corr-list { flex: 1; overflow-y: auto; padding: 12px; }
.corr-card {
  margin-bottom: 8px; padding: 10px 12px; border-radius: var(--radius-sm);
  border: 1px solid var(--border-color); border-left: 3px solid transparent;
  background: var(--bg-card); cursor: pointer; transition: box-shadow 0.15s;
}
.corr-card:hover { box-shadow: var(--shadow-sm); }
.corr-card.lv-l1 { border-left-color: #c2564f; }
.corr-card.lv-l2 { border-left-color: #b9812f; }
.corr-card.lv-l3 { border-left-color: #4f7a5b; }
.corr-card.lv-l4 { border-left-color: #7b6aa8; }

.corr-head { display: flex; align-items: baseline; gap: 6px; margin-bottom: 3px; }
.corr-badge { font-size: 11px; font-weight: 600; padding: 1px 6px; border-radius: var(--radius-xs); flex-shrink: 0; }
.corr-badge.lv-l1 { color: #c2564f; background: var(--accent-rouge-soft); }
.corr-badge.lv-l2 { color: #b9812f; background: var(--accent-amber-soft); }
.corr-badge.lv-l3 { color: #4f7a5b; background: var(--accent-soft); }
.corr-badge.lv-l4 { color: #7b6aa8; background: #f1eef8; }
.corr-original { font-size: var(--fs-sm); font-weight: 500; color: var(--text-primary); font-family: var(--font-mono); }
.corr-suggestion { font-size: var(--fs-xs); color: var(--accent); margin: 2px 0; padding-left: 2px; }
.corr-suggestion::before { content: '→ '; color: var(--text-disabled); }
.corr-message { font-size: var(--fs-xs); color: var(--text-secondary); line-height: 1.5; margin-bottom: 4px; }
.corr-actions { display: flex; gap: 4px; }
.corr-empty { padding: 48px 16px; text-align: center; color: var(--text-disabled); font-size: var(--fs-sm); }

/* ── 右键菜单 + 浮动输入 ── */
.ctx-menu {
  position: fixed; z-index: 4000; background: var(--bg-card); border: 1px solid var(--border-color);
  border-radius: var(--radius-md); padding: 8px 12px; box-shadow: var(--shadow-md);
  display: flex; align-items: center; gap: 8px; font-size: var(--fs-sm); max-width: 540px;
}
.ctx-text { color: var(--text-secondary); max-width: 160px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.float-input {
  position: fixed; z-index: 5000; background: var(--bg-card); border: 1px solid var(--border-color);
  border-radius: var(--radius-md); padding: 16px; width: 420px; max-width: 92vw; box-shadow: var(--shadow-md);
}
.fi-head { font-size: var(--fs-sm); color: var(--text-primary); margin-bottom: 8px; font-weight: 500; }
.fi-level { display: flex; align-items: center; gap: 8px; margin: 8px 0; }
.fi-level-label { font-size: var(--fs-xs); color: var(--text-secondary); white-space: nowrap; }
.fi-actions { display: flex; justify-content: flex-end; align-items: center; gap: 12px; margin-top: 8px; }
.fi-cancel { font-size: var(--fs-xs); color: var(--text-disabled); cursor: pointer; }
.fi-cancel:hover { color: var(--text-primary); }

/* ── 写作教练浮动按钮 ── */
.coach-fab {
  position: fixed; bottom: 28px; right: 28px; z-index: 2000;
  background: transparent; border: none; cursor: pointer;
  transition: transform 0.2s ease;
}
.coach-fab:hover { transform: scale(1.08); }
.coach-fab-img { width: 96px; height: 96px; object-fit: contain; opacity: 0.92; }
.coach-fab:hover .coach-fab-img { opacity: 1; }

/* ── 统一侧边栏（同层，推开写作区）── */
.panel--sidebar {
  width: 0; flex-shrink: 0; overflow: hidden;
  background: var(--bg-page); border-left: 1px solid transparent;
  display: flex; flex-direction: column;
  transition: width 0.25s ease;
}
.panel--sidebar.open { width: 380px; border-left-color: var(--border-color); }

/* ── tab 栏 ── */
.coach-tabs {
  display: flex; align-items: center; gap: 4px;
  padding: 8px 16px; border-bottom: 1px solid var(--border-color); flex-shrink: 0;
  background: var(--bg-card);
}
.coach-tab {
  padding: 8px 16px; border-radius: var(--radius-sm); font-size: var(--fs-base);
  color: var(--text-secondary); cursor: pointer;
  display: flex; align-items: center; gap: 5px;
  transition: color 0.1s, background 0.1s; white-space: nowrap;
}
.coach-tab:hover { color: var(--text-primary); background: var(--bg-hover); }
.coach-tab.active { color: var(--accent); font-weight: 600; }
.coach-tab-badge {
  font-size: 11px; font-weight: 600; min-width: 16px; height: 16px; line-height: 16px;
  text-align: center; border-radius: var(--radius-full); padding: 0 5px; margin-left: 2px;
  background: var(--accent-amber); color: var(--text-inverse);
}
.coach-tab-close {
  margin-left: auto; cursor: pointer; color: var(--text-disabled);
  padding: 4px; border-radius: var(--radius-sm); transition: color 0.1s, background 0.1s;
}
.coach-tab-close:hover { color: var(--text-primary); background: var(--bg-hover); }

/* ── 面板通用 ── */
.coach-panel { flex: 1; overflow-y: auto; display: flex; flex-direction: column; }

/* ── 诊断建议（据此重写） ── */
.diag-tips {
  flex-shrink: 0; max-height: 40%; overflow-y: auto;
  margin: 10px 12px 0; padding: 12px 14px;
  background: var(--accent-soft); border: 1px solid var(--border-color);
  border-radius: var(--radius-sm);
}
.diag-head {
  display: flex; align-items: baseline; justify-content: space-between;
  font-size: var(--fs-xs); font-weight: 600; color: var(--accent); margin-bottom: 8px;
}
.diag-close { color: var(--text-disabled); cursor: pointer; font-weight: 400; }
.diag-close:hover { color: var(--text-primary); }
.diag-delta { font-style: normal; font-weight: 400; color: var(--text-secondary); }
.diag-summary {
  margin: 0 0 8px; font-size: var(--fs-xs); line-height: 1.7; color: var(--text-secondary);
  display: -webkit-box; -webkit-line-clamp: 3; -webkit-box-orient: vertical; overflow: hidden;
}
.diag-list { margin: 0; padding-left: 16px; }
.diag-list li { font-size: var(--fs-xs); line-height: 1.7; color: var(--text-secondary); }
.coach-panel-off {
  padding: 48px 24px; text-align: center; font-size: var(--fs-sm); color: var(--text-disabled); line-height: 1.8;
}
.coach-link { color: var(--accent); cursor: pointer; font-weight: 500; }
.coach-link:hover { text-decoration: underline; }

/* ── 历史版本抽屉 ── */
.ver-toolbar { display: flex; gap: 8px; margin-bottom: 12px; }
.ver-empty { padding: 32px 0; text-align: center; color: var(--text-disabled); font-size: var(--fs-sm); }
.ver-row {
  padding: 10px 12px; border: 1px solid var(--border-color); border-radius: var(--radius-sm);
  margin-bottom: 8px; cursor: pointer; transition: border-color 0.15s, background 0.15s;
}
.ver-row:hover { border-color: var(--border-strong); }
.ver-row.active { border-color: var(--accent); background: var(--accent-soft); }
.ver-head { display: flex; align-items: center; gap: 10px; font-size: var(--fs-sm); }
.ver-no { font-weight: 600; color: var(--text-primary); }
.ver-time { color: var(--text-disabled); font-size: var(--fs-xs); }
.ver-chars { margin-left: auto; color: var(--text-disabled); font-size: var(--fs-xs); }
.ver-preview {
  margin-top: 4px; font-size: var(--fs-xs); color: var(--text-secondary);
  overflow: hidden; text-overflow: ellipsis; white-space: nowrap;
}
.ver-detail-head {
  display: flex; align-items: center; justify-content: space-between;
  margin: 16px 0 8px; font-size: var(--fs-base); font-weight: 600; color: var(--text-primary);
}
.ver-detail-body {
  padding: 12px; border-radius: var(--radius-sm); background: var(--bg-subtle);
  font-size: var(--fs-sm); line-height: 1.8; color: var(--text-secondary);
  white-space: pre-wrap; word-break: break-word; max-height: 40vh; overflow-y: auto;
}
.ver-compare-delta { margin: 14px 0 8px; font-size: var(--fs-sm); font-weight: 600; color: var(--text-primary); }
.ver-compare { display: flex; gap: 10px; }
.ver-compare-col { flex: 1; min-width: 0; }
.ver-compare-title { font-size: var(--fs-xs); color: var(--text-disabled); margin-bottom: 4px; }
.ver-compare-body {
  padding: 10px; border-radius: var(--radius-sm); background: var(--bg-subtle);
  font-size: var(--fs-xs); line-height: 1.8; color: var(--text-secondary);
  white-space: pre-wrap; word-break: break-word; max-height: 42vh; overflow-y: auto;
}

/* ── 移动端 ── */
@media (max-width: 768px) {
  .panel--write { padding: 16px 16px 24px; }
  .panel--sidebar.open {
    position: fixed; top: var(--topbar-h); right: 0; bottom: 0;
    width: 88vw; z-index: 1200; box-shadow: var(--shadow-lg);
  }
  .coach-fab-img { width: 72px; height: 72px; }
  .coach-fab { right: 16px; bottom: 16px; }
}
</style>
