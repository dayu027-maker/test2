import { createRouter, createWebHashHistory } from 'vue-router'

const router = createRouter({
  history: createWebHashHistory(),
  routes: [
    { path: '/', redirect: '/goods' },
    {
      path: '/goods',
      name: 'goods',
      component: () => import('@/views/GoodsListView.vue'),
      meta: { title: '商品商城' }
    },
    {
      path: '/goods/:skuId',
      name: 'goods-detail',
      component: () => import('@/views/GoodsDetailView.vue'),
      meta: { title: '商品详情' }
    },
    {
      path: '/cart',
      name: 'cart',
      component: () => import('@/views/CartView.vue'),
      meta: { title: '购物车' }
    },
    {
      path: '/checkout',
      name: 'checkout',
      component: () => import('@/views/CheckoutView.vue'),
      meta: { title: '确认订单' }
    },
    {
      path: '/pay/:orderNo',
      name: 'pay',
      component: () => import('@/views/PaymentView.vue'),
      meta: { title: '订单支付' }
    },
    {
      path: '/orders',
      name: 'orders',
      component: () => import('@/views/OrderListView.vue'),
      meta: { title: '我的订单' }
    },
    {
      path: '/orders/:orderNo',
      name: 'order-detail',
      component: () => import('@/views/OrderDetailView.vue'),
      meta: { title: '订单详情' }
    },
    { path: '/:pathMatch(.*)*', redirect: '/goods' }
  ]
})

router.afterEach((to) => {
  const title = (to.meta.title as string) || '订单系统'
  document.title = `${title} - 订单系统`
})

export default router
