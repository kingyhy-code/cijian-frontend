<template>
  <div class="nf">
    <h1>404</h1>
    <p>页面不存在</p>
    <router-link to="/" class="btn">返回首页</router-link>
  </div>
</template>

<style scoped>
.nf { text-align: center; padding: 80px 0; }
.nf h1 { font-size: 72px; color: var(--text-disabled); margin: 0; }
.nf p { color: var(--text-secondary); margin: 8px 0 24px; }
.btn {
  display: inline-block; padding: 8px 20px; border-radius: var(--radius-sm);
  border: 1px solid var(--text-primary); color: var(--bg-page); background: var(--text-primary);
  text-decoration: none; font-size: 14px;
}
.btn:hover { opacity: 0.85; }
</style>
