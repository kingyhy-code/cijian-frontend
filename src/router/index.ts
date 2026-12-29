import { createRouter, createWebHistory } from 'vue-router'
import { useUserStore } from '@/stores/user'

const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: '/',
      component: () => import('@/layout/DefaultLayout.vue'),
      children: [
        { path: '', name: 'Home', component: () => import('@/views/Home.vue'), meta: { title: '首页' } },
        { path: 'square', name: 'Inspiration', component: () => import('@/views/InspirationSquare.vue'), meta: { title: '广场' } },
        { path: 'library', name: 'Library', component: () => import('@/views/Library.vue'), meta: { title: '书库', auth: true } },
        { path: 'library/:id', name: 'BookReader', component: () => import('@/views/BookReader.vue'), meta: { title: '阅读', auth: true } },
        { path: 'search', name: 'Search', component: () => import('@/views/Search.vue'), meta: { title: '搜索' } },
        { path: 'work/:id', name: 'WorkDetail', component: () => import('@/views/WorkDetail.vue'), meta: { title: '作品详情' } },
        { path: 'wenzi', name: 'AgentChat', component: () => import('@/views/AgentChat.vue'), meta: { title: '问字 · AI教练', auth: true } },
        { path: 'study', name: 'Study', component: () => import('@/views/Study.vue'), meta: { title: '学习中心', auth: true } },

        { path: 'drafts', name: 'Drafts', component: () => import('@/views/Drafts.vue'), meta: { title: '草稿箱', auth: true } },
        { path: 'write', name: 'WorkEditor', component: () => import('@/views/WorkEditor.vue'), meta: { title: '写作品', auth: true } },
        { path: 'write/:id', name: 'WorkEdit', component: () => import('@/views/WorkEditor.vue'), meta: { title: '编辑作品', auth: true } },
        { path: 'publish', name: 'PublishSettings', component: () => import('@/views/PublishSettings.vue'), meta: { title: '发布设置', auth: true } },
        { path: 'publish/:id', name: 'PublishEditSettings', component: () => import('@/views/PublishSettings.vue'), meta: { title: '发布设置', auth: true } },
        { path: 'profile/:id', name: 'Profile', component: () => import('@/views/Profile.vue'), meta: { title: '个人空间' } },
        { path: 'settings', name: 'Settings', component: () => import('@/views/Settings.vue'), meta: { title: '设置', auth: true } },
        { path: 'tag/:tagName', name: 'TagWorks', component: () => import('@/views/TagWorks.vue'), meta: { title: '标签' } },
        { path: 'topic/:topicId', name: 'TopicWorks', component: () => import('@/views/TopicWorks.vue'), meta: { title: '话题' } },
        { path: 'user/:id/works', name: 'UserWorks', component: () => import('@/views/UserWorks.vue'), meta: { title: '作品列表' } },
      ],
    },
    {
      path: '/admin',
      component: () => import('@/layout/AdminLayout.vue'),
      children: [
        { path: '', name: 'AdminDashboard', component: () => import('@/views/admin/Dashboard.vue'), meta: { title: '运营看板' } },
        { path: 'masterpiece', name: 'AdminMasterpiece', component: () => import('@/views/admin/Masterpiece.vue'), meta: { title: '书库管理' } },
        { path: 'users', name: 'AdminUsers', component: () => import('@/views/admin/Users.vue'), meta: { title: '用户管理' } },
        { path: 'tasks', name: 'AdminTasks', component: () => import('@/views/admin/Tasks.vue'), meta: { title: '任务运维' } },
      ],
    },
    { path: '/login', name: 'Login', component: () => import('@/views/Login.vue'), meta: { title: '登录', guest: true } },
    { path: '/register', name: 'Register', component: () => import('@/views/Register.vue'), meta: { title: '注册', guest: true } },
    { path: '/forgot-password', name: 'ForgotPassword', component: () => import('@/views/ForgotPassword.vue'), meta: { title: '忘记密码', guest: true } },
    { path: '/reset-password', name: 'ResetPassword', component: () => import('@/views/ResetPassword.vue'), meta: { title: '重置密码', guest: true } },
    { path: '/:pathMatch(.*)*', name: 'NotFound', component: () => import('@/views/NotFound.vue'), meta: { title: '页面不存在' } },
  ],
})

router.beforeEach((to, _from, next) => {
  document.title = `${to.meta.title || '辞间'} - 辞间`
  const userStore = useUserStore()
  if (to.meta.auth && !userStore.isLoggedIn) {
    return next({ name: 'Login', query: { redirect: to.fullPath } })
  }
  if (to.meta.guest && userStore.isLoggedIn) {
    return next({ name: 'Home' })
  }
  next()
})

export default router
