# 辞间 — 前端

短篇叙事创作平台前端，Vue 3 + TypeScript + Vite + Element Plus + Pinia。集成 AI 写作教练（辞间 Agent），支持智能对话、学习计划、写作练习等交互。

## 技术栈

| 技术 | 用途 |
|---|---|
| Vue 3 (Composition API) | UI 框架 |
| TypeScript | 类型安全 |
| Vite | 构建工具 |
| Element Plus | 组件库 |
| Pinia | 状态管理 |
| Vue Router | 路由 |
| Axios | HTTP 请求 + Token 自动续期 |
| dayjs | 日期处理 |
| marked | Markdown 渲染 |
| mammoth | .docx 文档解析 |

## 启动

```bash
cd cijian-frontend
npm install
npm run dev        # http://localhost:5173
npm run build      # 生产构建 → dist/
```

## 目录结构

```
src/
├── api/              # API 请求封装
│   ├── request.ts      # Axios 实例 + 拦截器 + Token 自动续期
│   ├── user.ts         # 用户接口（注册/登录/验证邮箱/密码重置/Token刷新）
│   ├── content.ts      # 作品接口
│   ├── interaction.ts  # 互动接口（划句收藏/句子点赞）
│   ├── profile.ts      # 个人空间接口
│   ├── ai.ts           # AI Agent 对话 + 创作教练 + 阅读伴侣
│   ├── agent.ts        # Agent 进度接口（任务/画像/计划）
│   ├── notification.ts # 通知/私信接口
│   ├── search.ts       # 搜索接口
│   └── operation.ts    # 运营管理接口
├── assets/           # 静态资源 & 全局样式
├── layout/           # 布局组件（DefaultLayout / AdminLayout）
├── router/           # 路由配置 + 守卫（登录拦截/auth meta）
├── stores/           # Pinia 状态管理
├── types/            # TypeScript 类型定义
├── utils/            # 工具函数
├── components/       # 通用组件
└── views/            # 页面组件
    ├── AgentChat.vue   # 问字 · AI教练（核心页面）
    └── admin/          # 运营后台页面
```

## 页面路由

| 路径 | 页面 | 说明 | 鉴权 |
|------|------|------|------|
| `/` | 首页 | 赏·创·学·交流 | - |
| `/wenzi` | 问字 · AI教练 | Agent 对话 + 学习计划 + 写作练习 | 登录 |
| `/library` | 书库 | 名家/经典作品 | - |
| `/square` | 广场 | 灵感作品流 | - |
| `/search` | 搜索 | ES 全文检索 | - |
| `/write` | 写作品 | 创作编辑器 | 登录 |
| `/work/:id` | 作品详情 | 阅读 + 划句收藏 | - |
| `/profile/:id` | 个人空间 | 统计数据/标签分布 | - |
| `/settings` | 设置 | 资料编辑/密码修改 | 登录 |
| `/drafts` | 草稿箱 | 草稿管理 | 登录 |
| `/login` | 登录 | - | - |
| `/register` | 注册 | 注册后需邮箱验证 | - |
| `/forgot-password` | 忘记密码 | 6 位验证码 | - |
| `/reset-password` | 重置密码 | 验证码 + 新密码 | - |
| `/admin` | 运营后台 | 看板/审核/敏感词/用户管理 | - |

## AI 教练功能

AgentChat (`/wenzi`) 是核心 AI 交互页面，包含：

- **Agent 对话** — LangGraph ReAct 循环，LLM 自主决策调用工具
- **学习计划** — 对话中生成结构化学习大纲，左侧"学习地图"面板展示进度
- **写作练习** — Agent 出题后，对话区自动变为全屏写作编辑器，提交后切换回对话
- **目录式进度** — 已完成步骤显示绿色勾（☑），进行中高亮，点击即开始
- **登录保护** — 需登录才能使用

## 后端代理

开发模式下 Vite 代理转发 API：

| 路径前缀 | 目标服务 | 端口 |
|---|---|---|
| `/api/ai` | cijian-agent | 8001 |
| `/api/agent` | cijian-agent | 8001 |
| `/api/search` | cijian-search | 8087 |
| `/api/operation`, `/api/masterpiece` | cijian-operation | 8086 |

生产环境通过 Gateway (8080) 路由，Agent 使用 `/api/agent/**` 前缀。

## 功能覆盖

| 模块 | 功能 | 状态 |
|------|------|------|
| 用户 | 注册/登录/登出/邮箱验证/密码重置 | 已完成 |
| 认证 | JWT Bearer + X-User-Id + Token 自动续期 | 已完成 |
| 作品 | 发布/编辑/删除/详情/Feed 流 | 已完成 |
| 作品 | 划句收藏（鼠标选中 → 弹出收藏） | 已完成 |
| 社交 | 点赞/评论(嵌套)/收藏/批注/关注 | 已完成 |
| 通知 | 互动通知分类/未读计数/已读标记 | 已完成 |
| 私信 | 会话列表/聊天/已读 | 已完成 |
| AI | Agent 对话 + 学习计划 + 写作练习 | 已完成 |
| AI | 作品详情页创作教练/阅读伴侣面板 | 已完成 |
| AI | 全程对话式导读 | 已完成 |
| 阅读 | 纸色背景 + 夜间模式 + 字号调节 | 已完成 |
| 广场 | 卡片流 + 热搜榜 | 已完成 |
| 书库 | 分类标签 | 已完成 |
| 搜索 | ES 全文检索/搜索建议 | 已完成 |
| 用户画像 | 统计/标签分布/炼词报告 | 已完成 |
| 运营 | 看板/审核/敏感词/书库/用户管理 | 已完成 |

---

*最后更新：2025-06-05*
