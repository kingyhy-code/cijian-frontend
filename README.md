# 辞间 · 前端

短篇叙事创作 AI 教学平台前端，Vue 3 SPA。集成 AI 写作教练对话、作品创作发布、社交互动、全文搜索等功能。

## 技术栈

Vue 3 · TypeScript · Element Plus · Pinia · Vue Router · Axios · marked · mammoth · Vite

## 页面

| 路由 | 说明 |
|------|------|
| / | 首页 |
| /square | 广场（最新/最热/话题） |
| /library | 书库（名家作品） |
| /work/:id | 作品详情（阅读器 + 划词批注 + 评论） |
| /write | 创作编辑器 |
| /publish | 发布设置（话题/标签/封面/灵感源） |
| /wenzi | 问字 · AI 教练对话 |
| /profile/:id | 个人空间（作品/统计/徽章） |
| /drafts | 草稿箱 |
| /search | 全文检索 + 标签筛选 |
| /settings | 个人设置 |
| /admin | 运营后台 |
| /login /register | 登录/注册 |

## 快速启动

```bash
npm install
cp .env.example .env   # 填入后端地址
npm run dev             # http://localhost:5173
```

## 生产构建

```bash
npm run build           # 产出 dist/，部署到 nginx 静态托管
```

## 目录

```
src/
├── api/           # API 请求封装（Axios 拦截器 + Token 续期）
├── views/         # 页面组件
├── components/    # 通用组件
├── layout/        # 布局（DefaultLayout / AdminLayout）
├── router/        # 路由 + 导航守卫
├── stores/        # Pinia 状态管理
├── types/         # TypeScript 类型定义
└── utils/         # 工具函数
```
