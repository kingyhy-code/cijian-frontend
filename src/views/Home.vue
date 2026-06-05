<template>
  <div class="home-page">
    <div class="hero">
      <h1 class="hero-title">辞间</h1>
      <p class="hero-subtitle">赏 · 创 · 学 · 交流</p>
      <p class="hero-desc">
        用文字记录灵感，让故事遇见读者。<br />在辞间，每一段文字都是一次灵魂的相遇。
      </p>

      <div class="characters">
        <img src="/hero-read.png" alt="赏" />
        <img src="/hero-write.png" alt="创" />
        <img src="/hero-teacher.png" alt="学" class="teacher-img" />
        <img src="/hero-chat.png" alt="交流" class="chat-img" />
      </div>

      <div class="hero-cta">
        <router-link to="/write" class="cta-primary">开始创作</router-link>
        <router-link to="/square" class="cta-secondary">探索广场</router-link>
      </div>
    </div>
  </div>
</template>

<style scoped>
.home-page {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: calc(100vh - 64px);
  padding: 24px 24px 48px;
  margin-top: -48px;
}

.hero {
  text-align: center;
  max-width: 720px;
}

.hero-title {
  font-size: 56px;
  font-weight: 600;
  color: var(--text-primary);
  letter-spacing: 0.12em;
  margin: 0 0 8px;
}

.hero-subtitle {
  font-size: 16px;
  color: var(--text-disabled);
  letter-spacing: 0.25em;
  margin: 0 0 24px;
}

.hero-desc {
  font-size: var(--text-base);
  line-height: var(--leading-base);
  color: var(--text-secondary);
  margin: 0 0 36px;
}

.characters {
  display: flex;
  justify-content: center;
  align-items: center;
  gap: 16px;
  margin-bottom: 40px;
  flex-wrap: nowrap;
}

.characters img {
  width: 120px;
  height: auto;
  object-fit: contain;
  transition: transform 0.2s;
  flex-shrink: 1;
  min-width: 0;
}

.characters img:hover {
  transform: translateY(-6px);
}

.teacher-img {
  width: 155px !important;
}

.chat-img {
  width: 185px !important;
  position: relative;
  top: 14px;
}

.hero-cta {
  display: flex;
  gap: 12px;
  justify-content: center;
  flex-wrap: wrap;
}

.cta-primary {
  display: inline-flex;
  align-items: center;
  padding: 10px 28px;
  border: 1px solid var(--text-primary);
  border-radius: var(--radius-sm);
  background: var(--text-primary);
  color: var(--bg-page);
  font-size: 15px;
  font-weight: 500;
  text-decoration: none;
  transition: opacity 0.15s;
}
.cta-primary:hover { opacity: 0.85; }

.cta-secondary {
  display: inline-flex;
  align-items: center;
  padding: 10px 28px;
  border: 1px solid var(--border-color);
  border-radius: var(--radius-sm);
  background: transparent;
  color: var(--text-primary);
  font-size: 15px;
  text-decoration: none;
  transition: border-color 0.15s, background 0.15s;
}
.cta-secondary:hover { border-color: var(--text-primary); background: rgba(0, 0, 0, 0.02); }

@media (max-width: 768px) {
  .hero-title { font-size: 36px; }
  .hero-desc { font-size: 15px; }
  .characters { gap: 8px; flex-wrap: wrap; }
  .characters img { width: 80px; }
  .teacher-img { width: 100px !important; }
  .chat-img { width: 120px !important; }
  .hero-cta { flex-direction: column; align-items: center; }
  .cta-primary, .cta-secondary { width: 200px; text-align: center; justify-content: center; }
}
</style>
