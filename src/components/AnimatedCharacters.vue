<template>
  <div class="characters-container">
    <!-- Purple tall rectangle - Back layer -->
    <div
      ref="purpleRef"
      class="character"
      :style="purpleStyle"
    >
      <div class="eyes-wrapper" :style="purpleEyeStyle">
        <div class="eye" :class="{ blinking: isPurpleBlinking }" :style="{ width: '18px', height: isPurpleBlinking ? '2px' : '18px' }">
          <div class="pupil" :style="{ width: '7px', height: '7px', transform: `translate(${purpleEyeLX}px, ${purpleEyeLY}px)` }" />
        </div>
        <div class="eye" :class="{ blinking: isPurpleBlinking }" :style="{ width: '18px', height: isPurpleBlinking ? '2px' : '18px' }">
          <div class="pupil" :style="{ width: '7px', height: '7px', transform: `translate(${purpleEyeRX}px, ${purpleEyeRY}px)` }" />
        </div>
      </div>
    </div>

    <!-- Black medium rectangle - Middle layer -->
    <div
      ref="blackRef"
      class="character"
      :style="blackStyle"
    >
      <div class="eyes-wrapper" :style="blackEyeStyle">
        <div class="eye" :class="{ blinking: isBlackBlinking }" :style="{ width: '16px', height: isBlackBlinking ? '2px' : '16px' }">
          <div class="pupil" :style="{ width: '6px', height: '6px', transform: `translate(${blackEyeLX}px, ${blackEyeLY}px)` }" />
        </div>
        <div class="eye" :class="{ blinking: isBlackBlinking }" :style="{ width: '16px', height: isBlackBlinking ? '2px' : '16px' }">
          <div class="pupil" :style="{ width: '6px', height: '6px', transform: `translate(${blackEyeRX}px, ${blackEyeRY}px)` }" />
        </div>
      </div>
    </div>

    <!-- Orange semi-circle - Front left -->
    <div ref="orangeRef" class="character" :style="orangeStyle">
      <div class="eyes-wrapper" :style="orangeEyeStyle">
        <div class="pupil-dot" :style="pupilDotStyle(orangePupilLX, orangePupilLY)" />
        <div class="pupil-dot" :style="pupilDotStyle(orangePupilRX, orangePupilRY)" />
      </div>
    </div>

    <!-- Yellow rounded rectangle - Front right -->
    <div ref="yellowRef" class="character" :style="yellowStyle">
      <div class="eyes-wrapper" :style="yellowEyeStyle">
        <div class="pupil-dot" :style="pupilDotStyle(yellowPupilLX, yellowPupilLY)" />
        <div class="pupil-dot" :style="pupilDotStyle(yellowPupilRX, yellowPupilRY)" />
      </div>
      <div class="mouth-line" :style="yellowMouthStyle" />
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'

const props = withDefaults(defineProps<{
  isTyping?: boolean
  showPassword?: boolean
  passwordLength?: number
}>(), {
  isTyping: false,
  showPassword: false,
  passwordLength: 0,
})

const mouseX = ref(0)
const mouseY = ref(0)
const isPurpleBlinking = ref(false)
const isBlackBlinking = ref(false)
const isLookingAtEachOther = ref(false)
const isPurplePeeking = ref(false)

const purpleRef = ref<HTMLElement>()
const blackRef = ref<HTMLElement>()
const orangeRef = ref<HTMLElement>()
const yellowRef = ref<HTMLElement>()

let blinkTimers: ReturnType<typeof window.setTimeout>[] = []
let lookTimer: number | null = null

function onMouseMove(e: MouseEvent) {
  mouseX.value = e.clientX
  mouseY.value = e.clientY
}

function calcPos(el: HTMLElement | undefined) {
  if (!el) return { faceX: 0, faceY: 0, bodySkew: 0 }
  const rect = el.getBoundingClientRect()
  const cx = rect.left + rect.width / 2
  const cy = rect.top + rect.height / 3
  const dx = mouseX.value - cx
  const dy = mouseY.value - cy
  return {
    faceX: Math.max(-15, Math.min(15, dx / 20)),
    faceY: Math.max(-10, Math.min(10, dy / 30)),
    bodySkew: Math.max(-6, Math.min(6, -dx / 120)),
  }
}

const purplePos = computed(() => calcPos(purpleRef.value))
const blackPos = computed(() => calcPos(blackRef.value))
const orangePos = computed(() => calcPos(orangeRef.value))
const yellowPos = computed(() => calcPos(yellowRef.value))

const isHidingPassword = computed(() => props.passwordLength > 0 && !props.showPassword)
const isShowingPassword = computed(() => props.passwordLength > 0 && props.showPassword)

// Purple styles
const purpleStyle = computed(() => ({
  left: '70px',
  width: '180px',
  height: (props.isTyping || isHidingPassword.value) ? '440px' : '400px',
  backgroundColor: '#6C3FF5',
  borderRadius: '10px 10px 0 0',
  zIndex: 1,
  transform: isShowingPassword.value
    ? 'skewX(0deg)'
    : (props.isTyping || isHidingPassword.value)
      ? `skewX(${(purplePos.value.bodySkew || 0) - 12}deg) translateX(40px)`
      : `skewX(${purplePos.value.bodySkew || 0}deg)`,
  transformOrigin: 'bottom center',
}))

// Black styles
const blackStyle = computed(() => ({
  left: '240px',
  width: '120px',
  height: '310px',
  backgroundColor: '#2D2D2D',
  borderRadius: '8px 8px 0 0',
  zIndex: 2,
  transform: isShowingPassword.value
    ? 'skewX(0deg)'
    : isLookingAtEachOther.value
      ? `skewX(${(blackPos.value.bodySkew || 0) * 1.5 + 10}deg) translateX(20px)`
      : (props.isTyping || isHidingPassword.value)
        ? `skewX(${(blackPos.value.bodySkew || 0) * 1.5}deg)`
        : `skewX(${blackPos.value.bodySkew || 0}deg)`,
  transformOrigin: 'bottom center',
}))

const orangeStyle = computed(() => ({
  left: '0px',
  width: '240px',
  height: '200px',
  backgroundColor: '#FF9B6B',
  borderRadius: '120px 120px 0 0',
  zIndex: 3,
  transform: isShowingPassword.value ? 'skewX(0deg)' : `skewX(${orangePos.value.bodySkew || 0}deg)`,
  transformOrigin: 'bottom center',
}))

const yellowStyle = computed(() => ({
  left: '310px',
  width: '140px',
  height: '230px',
  backgroundColor: '#E8D754',
  borderRadius: '70px 70px 0 0',
  zIndex: 4,
  transform: isShowingPassword.value ? 'skewX(0deg)' : `skewX(${yellowPos.value.bodySkew || 0}deg)`,
  transformOrigin: 'bottom center',
}))

// Eye positions
function eyeVals(el: HTMLElement | undefined, baseX: number, baseY: number, gaze: { x?: number, y?: number } = {}) {
  const pos = calcPos(el)
  if (gaze.x !== undefined && gaze.y !== undefined) {
    return { left: `${baseX}px`, top: `${baseY}px` }
  }
  return { left: `${baseX + pos.faceX}px`, top: `${baseY + pos.faceY}px` }
}

const purpleEyeLX = ref(0); const purpleEyeLY = ref(0)
const purpleEyeRX = ref(0); const purpleEyeRY = ref(0)
const blackEyeLX = ref(0); const blackEyeLY = ref(0)
const blackEyeRX = ref(0); const blackEyeRY = ref(0)
const orangePupilLX = ref(0); const orangePupilLY = ref(0)
const orangePupilRX = ref(0); const orangePupilRY = ref(0)
const yellowPupilLX = ref(0); const yellowPupilLY = ref(0)
const yellowPupilRX = ref(0); const yellowPupilRY = ref(0)

function updatePupils() {
  const pw = isShowingPassword.value
  const laeo = isLookingAtEachOther.value
  const peek = isPurplePeeking.value

  // Purple pupils
  if (pw) {
    purpleEyeLX.value = peek ? 4 : -4; purpleEyeLY.value = peek ? 5 : -4
    purpleEyeRX.value = peek ? 4 : -4; purpleEyeRY.value = peek ? 5 : -4
  } else if (laeo) {
    purpleEyeLX.value = 3; purpleEyeLY.value = 4
    purpleEyeRX.value = 3; purpleEyeRY.value = 4
  } else {
    const e = calcPos(purpleRef.value)
    purpleEyeLX.value = 0; purpleEyeLY.value = 0
    purpleEyeRX.value = 0; purpleEyeRY.value = 0
  }

  // Black pupils
  if (pw) {
    blackEyeLX.value = -4; blackEyeLY.value = -4
    blackEyeRX.value = -4; blackEyeRY.value = -4
  } else if (laeo) {
    blackEyeLX.value = 0; blackEyeLY.value = -4
    blackEyeRX.value = 0; blackEyeRY.value = -4
  } else {
    blackEyeLX.value = 0; blackEyeLY.value = 0
    blackEyeRX.value = 0; blackEyeRY.value = 0
  }

  // Orange pupils
  if (pw) { orangePupilLX.value = -5; orangePupilLY.value = -4; orangePupilRX.value = -5; orangePupilRY.value = -4 }
  else { orangePupilLX.value = 0; orangePupilLY.value = 0; orangePupilRX.value = 0; orangePupilRY.value = 0 }

  // Yellow pupils
  if (pw) { yellowPupilLX.value = -5; yellowPupilLY.value = -4; yellowPupilRX.value = -5; yellowPupilRY.value = -4 }
  else { yellowPupilLX.value = 0; yellowPupilLY.value = 0; yellowPupilRX.value = 0; yellowPupilRY.value = 0 }
}

const purpleEyeStyle = computed(() => {
  const pw = isShowingPassword.value
  const laeo = isLookingAtEachOther.value
  return {
    left: pw ? '20px' : laeo ? '55px' : `${45 + (purplePos.value.faceX || 0)}px`,
    top: pw ? '35px' : laeo ? '65px' : `${40 + (purplePos.value.faceY || 0)}px`,
  }
})
const blackEyeStyle = computed(() => {
  const pw = isShowingPassword.value
  const laeo = isLookingAtEachOther.value
  return {
    left: pw ? '10px' : laeo ? '32px' : `${26 + (blackPos.value.faceX || 0)}px`,
    top: pw ? '28px' : laeo ? '12px' : `${32 + (blackPos.value.faceY || 0)}px`,
  }
})
const orangeEyeStyle = computed(() => ({
  left: isShowingPassword.value ? '50px' : `${82 + (orangePos.value.faceX || 0)}px`,
  top: isShowingPassword.value ? '85px' : `${90 + (orangePos.value.faceY || 0)}px`,
}))
const yellowEyeStyle = computed(() => ({
  left: isShowingPassword.value ? '20px' : `${52 + (yellowPos.value.faceX || 0)}px`,
  top: isShowingPassword.value ? '35px' : `${40 + (yellowPos.value.faceY || 0)}px`,
}))
const yellowMouthStyle = computed(() => ({
  left: isShowingPassword.value ? '10px' : `${40 + (yellowPos.value.faceX || 0)}px`,
  top: isShowingPassword.value ? '88px' : `${88 + (yellowPos.value.faceY || 0)}px`,
}))

function pupilDotStyle(x: number, y: number) {
  return { width: '12px', height: '12px', backgroundColor: '#2D2D2D', borderRadius: '50%', transform: `translate(${x}px, ${y}px)`, transition: 'transform 0.1s ease-out' }
}

// Blinking
function scheduleBlink(setter: (v: boolean) => void) {
  const loop = () => {
    const timeout = setTimeout(() => {
      setter(true)
      setTimeout(() => {
        setter(false)
        loop()
      }, 150)
    }, Math.random() * 3000 + 2000)
    blinkTimers.push(timeout)
  }
  loop()
}

// Typing → look at each other
watch(() => props.isTyping, (v) => {
  if (v) {
    isLookingAtEachOther.value = true
    if (lookTimer) clearTimeout(lookTimer)
    lookTimer = window.setTimeout(() => { isLookingAtEachOther.value = false }, 800)
  } else {
    isLookingAtEachOther.value = false
  }
})

// Password peek
let peekTimer: number | null = null
watch([() => props.passwordLength, () => props.showPassword], ([len, show]) => {
  if (len > 0 && show) {
    const schedule = () => {
      peekTimer = window.setTimeout(() => {
        isPurplePeeking.value = true
        setTimeout(() => {
          isPurplePeeking.value = false
          schedule()
        }, 800)
      }, Math.random() * 2000 + 1000)
    }
    schedule()
  } else {
    isPurplePeeking.value = false
    if (peekTimer) clearTimeout(peekTimer)
  }
})

onMounted(() => {
  window.addEventListener('mousemove', onMouseMove)
  scheduleBlink((v) => (isPurpleBlinking.value = v))
  scheduleBlink((v) => (isBlackBlinking.value = v))
  // periodic pupil update
  setInterval(updatePupils, 100)
})

onUnmounted(() => {
  window.removeEventListener('mousemove', onMouseMove)
  blinkTimers.forEach(clearTimeout)
  if (lookTimer) clearTimeout(lookTimer)
  if (peekTimer) clearTimeout(peekTimer)
})
</script>

<style scoped>
.characters-container {
  position: relative;
  width: 550px;
  height: 400px;
}

.character {
  position: absolute;
  bottom: 0;
  transition: all 0.7s ease-in-out;
}

.eyes-wrapper {
  position: absolute;
  display: flex;
  gap: 8px;
  transition: all 0.7s ease-in-out;
}

/* Purple & Black eyes */
.character:nth-child(1) .eyes-wrapper { gap: 8px; }
.character:nth-child(2) .eyes-wrapper { gap: 6px; }
/* Orange & Yellow eyes */
.character:nth-child(3) .eyes-wrapper { gap: 8px; }
.character:nth-child(4) .eyes-wrapper { gap: 6px; }

.eye {
  border-radius: 50%;
  background: white;
  display: flex;
  align-items: center;
  justify-content: center;
  transition: height 0.15s, width 0.15s;
  overflow: hidden;
}

.pupil {
  border-radius: 50%;
  background: #2D2D2D;
  transition: transform 0.1s ease-out;
}

.pupil-dot {
  transition: transform 0.1s ease-out;
}

.mouth-line {
  position: absolute;
  width: 80px;
  height: 4px;
  background: #2D2D2D;
  border-radius: 2px;
  transition: all 0.2s ease-out;
}
</style>
