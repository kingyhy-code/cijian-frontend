<template>
  <div class="blobs-stage">
    <canvas ref="canvas" class="blobs-canvas" />
  </div>
</template>

<script setup lang="ts">
import { ref, onMounted, onUnmounted, watch } from 'vue'

const props = withDefaults(defineProps<{
  isTyping?: boolean
  showPassword?: boolean
  passwordLength?: number
}>(), {
  isTyping: false,
  showPassword: false,
  passwordLength: 0,
})

const canvas = ref<HTMLCanvasElement | null>(null)
let animId = 0
let mouseX = 0, mouseY = 0
let blinkTimer = 0

interface Eye {
  x: number; y: number; r: number; pupilX: number; pupilY: number; pupilR: number
  blinkProgress: number; blinkDir: number
}
interface Blob {
  cx: number; cy: number; rx: number; ry: number; color: string
  eyes: Eye[]; offsetX: number; offsetY: number; baseX: number; baseY: number
}

const blobs: Blob[] = [
  { cx: 0, cy: 0, rx: 90, ry: 100, color: '#a78bfa', eyes: [], offsetX: 0, offsetY: 0, baseX: 0.5, baseY: 0.22 },
  { cx: 0, cy: 0, rx: 70, ry: 75, color: '#1a1a1a', eyes: [], offsetX: 0, offsetY: 0, baseX: 0.35, baseY: 0.40 },
  { cx: 0, cy: 0, rx: 55, ry: 50, color: '#f97316', eyes: [], offsetX: 0, offsetY: 0, baseX: 0.68, baseY: 0.55 },
  { cx: 0, cy: 0, rx: 40, ry: 42, color: '#eab308', eyes: [], offsetX: 0, offsetY: 0, baseX: 0.3, baseY: 0.68 },
]

function initEyes(blob: Blob) {
  blob.eyes = [
    { x: 0, y: 0, r: 8, pupilX: 0, pupilY: 0, pupilR: 3.5, blinkProgress: 0, blinkDir: 0 },
    { x: 0, y: 0, r: 8, pupilX: 0, pupilY: 0, pupilR: 3.5, blinkProgress: 0, blinkDir: 0 },
  ]
}

function positionBlobs(w: number, h: number) {
  blobs.forEach(b => {
    b.cx = w * b.baseX + Math.sin(Date.now() * 0.0005 + b.baseX * 10) * 6
    b.cy = h * b.baseY + Math.cos(Date.now() * 0.0005 + b.baseY * 10) * 6
  })
}

function positionEyes(blob: Blob) {
  const ex1 = blob.cx - blob.rx * 0.22
  const ex2 = blob.cx + blob.rx * 0.22
  const ey = blob.cy - blob.ry * 0.08
  blob.eyes[0].x = ex1; blob.eyes[0].y = ey; blob.eyes[0].r = blob.rx * 0.09
  blob.eyes[1].x = ex2; blob.eyes[1].y = ey; blob.eyes[1].r = blob.rx * 0.09
  blob.eyes.forEach(e => { e.pupilR = e.r * 0.42 })
}

function drawBlob(ctx: CanvasRenderingContext2D, b: Blob) {
  ctx.save()

  // shadow
  ctx.beginPath()
  ctx.ellipse(b.cx + b.offsetX, b.cy + b.offsetY + 6, b.rx * 0.9, b.ry, 0, 0, Math.PI * 2)
  ctx.fillStyle = 'rgba(0,0,0,0.08)'
  ctx.fill()

  // body gradient
  const grad = ctx.createRadialGradient(b.cx + b.offsetX - b.rx * 0.25, b.cy + b.offsetY - b.ry * 0.3, b.rx * 0.1, b.cx + b.offsetX, b.cy + b.offsetY, b.rx)
  grad.addColorStop(0, lightenColor(b.color, 30))
  grad.addColorStop(1, b.color)
  ctx.beginPath()
  ctx.ellipse(b.cx + b.offsetX, b.cy + b.offsetY, b.rx, b.ry, 0, 0, Math.PI * 2)
  ctx.fillStyle = grad
  ctx.fill()

  // eyes
  b.eyes.forEach(eye => {
    // white
    ctx.beginPath()
    ctx.ellipse(eye.x + b.offsetX, eye.y + b.offsetY, eye.r, eye.r * (1 - eye.blinkProgress * 0.85), 0, 0, Math.PI * 2)
    ctx.fillStyle = '#fff'
    ctx.fill()

    // pupil
    if (eye.blinkProgress < 0.7) {
      ctx.beginPath()
      ctx.arc(eye.pupilX + b.offsetX, eye.pupilY + b.offsetY, eye.pupilR * (1 - eye.blinkProgress), 0, Math.PI * 2)
      ctx.fillStyle = '#1a1a1a'
      ctx.fill()

      // highlight
      ctx.beginPath()
      ctx.arc(eye.pupilX + b.offsetX - eye.pupilR * 0.25, eye.pupilY + b.offsetY - eye.pupilR * 0.3, eye.pupilR * 0.3, 0, Math.PI * 2)
      ctx.fillStyle = '#fff'
      ctx.fill()
    }
  })

  ctx.restore()
}

function lightenColor(hex: string, percent: number): string {
  const num = parseInt(hex.replace('#', ''), 16)
  const r = Math.min(255, (num >> 16) + percent)
  const g = Math.min(255, ((num >> 8) & 0x00FF) + percent)
  const b = Math.min(255, (num & 0x0000FF) + percent)
  return `rgb(${r},${g},${b})`
}

let time = 0
function animate() {
  const c = canvas.value
  if (!c) return
  const ctx = c.getContext('2d')
  if (!ctx) return
  const w = c.width = c.offsetWidth * devicePixelRatio
  const h = c.height = c.offsetHeight * devicePixelRatio
  ctx.scale(devicePixelRatio, devicePixelRatio)
  const cw = c.offsetWidth
  const ch = c.offsetHeight
  ctx.clearRect(0, 0, cw, ch)

  // bg
  ctx.fillStyle = '#fafafa'
  ctx.fillRect(0, 0, cw, ch)

  positionBlobs(cw, ch)

  // mouse influence
  const mx = mouseX - cw / 2
  const my = mouseY - ch / 2
  blobs.forEach((b, i) => {
    const factor = 0.02 + i * 0.008
    b.offsetX += (mx * factor - b.offsetX) * 0.04
    b.offsetY += (my * factor - b.offsetY) * 0.04
  })

  // eye behavior
  if (props.isTyping) {
    blobs.forEach((b, i) => {
      const other = blobs[(i + 1) % 4]
      b.eyes.forEach(e => {
        const dx = other.cx + other.offsetX - e.x
        const dy = other.cy + other.offsetY - e.y
        const d = Math.sqrt(dx * dx + dy * dy) || 1
        e.pupilX = e.x + (dx / d) * e.r * 0.35
        e.pupilY = e.y + (dy / d) * e.r * 0.25
      })
    })
  } else if (props.showPassword) {
    blobs.forEach(b => {
      b.eyes.forEach(e => {
        const tx = cw * 0.5
        const ty = ch * 0.88
        const dx = tx - e.x
        const dy = ty - e.y
        const d = Math.sqrt(dx * dx + dy * dy) || 1
        e.pupilX = e.x + (dx / d) * e.r * 0.45
        e.pupilY = e.y + (dy / d) * e.r * 0.35
      })
    })
    if (props.passwordLength > 0) {
      blobs.forEach((b, i) => { b.offsetY += Math.sin(time * 0.02 + i) * 2.5 })
    }
  } else {
    blobs.forEach(b => {
      b.eyes.forEach(e => {
        const dx = mouseX - e.x
        const dy = mouseY - e.y
        const d = Math.sqrt(dx * dx + dy * dy) || 1
        e.pupilX = e.x + (dx / d) * e.r * 0.3
        e.pupilY = e.y + (dy / d) * e.r * 0.2
      })
    })
  }

  blobs.forEach(b => { initEyes(b); positionEyes(b) })

  // blink
  blinkTimer++
  if (blinkTimer > 70 + Math.random() * 150) {
    blinkTimer = 0
    const b = blobs[Math.floor(Math.random() * 4)]
    b.eyes.forEach(e => { e.blinkDir = 1 })
  }
  blobs.forEach(b => {
    b.eyes.forEach(e => {
      if (e.blinkDir > 0) { e.blinkProgress = Math.min(1, e.blinkProgress + 0.2); if (e.blinkProgress >= 1) e.blinkDir = -1 }
      else { e.blinkProgress = Math.max(0, e.blinkProgress - 0.14) }
    })
  })

  blobs.forEach(b => drawBlob(ctx, b))
  time++
  animId = requestAnimationFrame(animate)
}

function onMouseMove(e: MouseEvent) {
  const c = canvas.value; if (!c) return
  const r = c.getBoundingClientRect()
  mouseX = e.clientX - r.left
  mouseY = e.clientY - r.top
}

onMounted(() => {
  window.addEventListener('mousemove', onMouseMove)
  animId = requestAnimationFrame(animate)
})
onUnmounted(() => {
  window.removeEventListener('mousemove', onMouseMove)
  cancelAnimationFrame(animId)
})
</script>

<style scoped>
.blobs-stage {
  width: 100%; height: 100%;
  display: flex; align-items: center; justify-content: center;
}
.blobs-canvas {
  width: 100%; height: 100%;
  display: block;
}
</style>
