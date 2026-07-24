import { createRouter, createWebHistory } from 'vue-router'
import Layout from '@/views/Layout.vue'

const routes = [
  {
    path: '/',
    component: Layout,
    redirect: '/home',
    children: [
      {
        path: 'home',
        name: 'Home',
        component: () => import('@/views/Home.vue'),
        meta: { title: '首页' }
      },
      {
        path: 'line-query',
        name: 'LineQuery',
        component: () => import('@/views/LineQuery.vue'),
        meta: { title: '公交线路查询' }
      },
      {
        path: 'station-query',
        name: 'StationQuery',
        component: () => import('@/views/StationQuery.vue'),
        meta: { title: '站点查询' }
      },
      {
        path: 'transfer-query',
        name: 'TransferQuery',
        component: () => import('@/views/TransferQuery.vue'),
        meta: { title: '换乘方案查询' }
      },
      {
        path: 'real-time',
        name: 'RealTime',
        component: () => import('@/views/RealTime.vue'),
        meta: { title: '实时公交位置' }
      },
      {
        path: 'favorites',
        name: 'Favorites',
        component: () => import('@/views/Favorites.vue'),
        meta: { title: '我的收藏' }
      },
      {
        path: 'history',
        name: 'History',
        component: () => import('@/views/History.vue'),
        meta: { title: '历史查询' }
      }
    ]
  },
  {
    path: '/dashboard',
    name: 'Dashboard',
    component: () => import('@/views/Dashboard.vue'),
    meta: { title: '公交运营数据可视化大屏' }
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

router.beforeEach((to, from, next) => {
  document.title = to.meta.title ? `${to.meta.title} - 城市公共交通信息系统` : '城市公共交通信息系统'
  next()
})

export default router
