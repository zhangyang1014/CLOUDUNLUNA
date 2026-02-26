import { createRouter, createWebHashHistory } from 'vue-router'

// 路由配置
export const asyncRoutes = [
  {
    path: '/',
    component: () => import('@/Layout/index.vue'),
    redirect: '/dashboard',
    children: [
      {
        path: 'dashboard',
        name: 'dashboard',
        component: () => import('@/pages/Dashboard/index.vue'),
        meta: {
          title: '仪表盘',
          icon: 'Notebook',
          hidden: false
        }
      },
      {
        path: 'call-management/outreach-tasks',
        name: 'call-management-outreach-tasks',
        component: () => import('@/pages/CallManagement/OutreachTasks/index.vue'),
        meta: {
          title: '触达任务',
          icon: 'Tickets',
          hidden: false,
          parent: '触达管理'
        }
      },
      {
        path: 'call-management/outreach-strategies',
        name: 'call-management-outreach-strategies',
        component: () => import('@/pages/CallManagement/OutreachStrategies/index.vue'),
        meta: {
          title: '触达策略',
          icon: 'Operation',
          hidden: false,
          parent: '触达管理'
        }
      },
      {
        path: 'call-management/call-details',
        name: 'call-management-call-details',
        component: () => import('@/pages/CallManagement/CallDetails/index.vue'),
        meta: {
          title: '通话明细',
          icon: 'Document',
          hidden: false,
          parent: '触达管理'
        }
      },
      {
        path: 'call-management/task-details',
        name: 'call-management-task-details',
        component: () => import('@/pages/CallManagement/taskDetail/index.vue'),
        meta: {
          title: '任务执行明细',
          icon: 'Document',
          hidden: false,
          parent: '触达管理'
        }
      },
      {
        path: 'call-management/task-details/:taskName',
        name: 'call-management-task-details-from-outreach',
        component: () => import('@/pages/CallManagement/taskDetail/index.vue'),
        meta: {
          title: '任务执行明细',
          icon: 'Document',
          hidden: true,
          parent: '触达管理',
          // 如果从触达任务跳转过来，高亮触达任务
          activeMenu: 'call-management-outreach-tasks'
        }
      },
      {
        path: 'call-management/message-details',
        name: 'call-management-message-details',
        component: () => import('@/pages/CallManagement/MessageDetails/index.vue'),
        meta: {
          title: '消息触达明细',
          icon: 'Document',
          hidden: false,
          parent: '触达管理'
        }
      },
      {
        path: 'ai-robot/robot',
        name: 'ai-robot-robot',
        component: () => import('@/pages/AIRobot/Robot/index.vue'),
        meta: {
          title: '机器人',
          icon: 'Custom',
          hidden: false,
          parent: 'AI机器人'
        }
      },
      {
        path: 'ai-robot/dialogue-scripts',
        name: 'ai-robot-dialogue-scripts',
        component: () => import('@/pages/AIRobot/DialogueScripts/index.vue'),
        meta: {
          title: '话术文案',
          icon: 'Outline',
          hidden: false,
          parent: 'AI机器人'
        }
      },
      {
        path: 'client-management/client-list',
        name: 'client-management-client-list',
        component: () => import('@/pages/ClientManagement/ClientList/index.vue'),
        meta: {
          title: '甲方列表',
          icon: 'Custom',
          hidden: false,
          parent: '甲方管理'
        }
      },
      {
        path: 'client-management/client-tasks',
        name: 'client-management-client-tasks',
        component: () => import('@/pages/ClientManagement/ClientTasks/index.vue'),
        meta: {
          title: '甲方任务',
          icon: 'Order',
          hidden: false,
          parent: '甲方管理'
        }
      },
      {
        path: 'client-management/client-strategies',
        name: 'client-management-client-strategies',
        component: () => import('@/pages/ClientManagement/ClientStrategies/index.vue'),
        meta: {
          title: '甲方策略',
          icon: 'Operation',
          hidden: false,
          parent: '甲方管理'
        }
      }
    ]
  }
]

export const constantRoutes = [
  {
    path: '/login',
    name: 'Login',
    component: () => import('@/pages/Login/index.vue'),
    meta: {
      title: '登录',
      hidden: true
    }
  },
  ...asyncRoutes
]

const router = createRouter({
  history: createWebHashHistory(),
  routes: constantRoutes,
  scrollBehavior: () => ({ y: 0 }),
});

// 路由守卫
router.beforeEach((to, from, next) => {
  const token = localStorage.getItem('x-auth-token')

  // 如果是登录页面，直接放行
  if (to.path === '/login') {
    next()
    return
  }

  // 如果没有token，跳转到登录页
  if (!token) {
    next('/login')
    return
  }

  // 如果有token，放行
  next()
})

export default router

