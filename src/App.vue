<template>
  <!-- 全局中文语言包：原来靠 app.use(ElementPlus, { locale }) 注入，
       改按需引入后由 ConfigProvider 提供，否则分页等内置文案会回退英文 -->
  <el-config-provider :locale="zhCn">
    <router-view />
  </el-config-provider>
</template>

<script setup lang="ts">
import zhCn from 'element-plus/dist/locale/zh-cn.mjs'
</script>
