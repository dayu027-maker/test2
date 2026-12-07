<script setup lang="ts">
import { computed } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useCartStore } from '@/stores/cart'

const route = useRoute()
const router = useRouter()
const cart = useCartStore()
const activeMenu = computed(() => {
  if (route.path.startsWith('/orders')) {
    return '/orders'
  }
  if (route.path === '/cart' || route.path === '/checkout') {
    return '/cart'
  }
  return '/goods'
})
</script>

<template>
  <div class="layout">
    <header class="topbar">
      <div class="topbar-inner">
        <div class="brand" @click="router.push('/goods')">🛒 订单系统</div>
        <el-menu :default-active="activeMenu" mode="horizontal" router class="nav" :ellipsis="false">
          <el-menu-item index="/goods">商品商城</el-menu-item>
          <el-menu-item index="/cart">
            <span class="cart-menu">
              购物车
              <el-badge v-if="cart.count > 0" :value="cart.count" type="danger" class="cart-badge" />
            </span>
          </el-menu-item>
          <el-menu-item index="/orders">我的订单</el-menu-item>
        </el-menu>
        <div class="user">演示用户（uid: 10001）</div>
      </div>
    </header>
    <main class="content">
      <router-view />
    </main>
    <footer class="footer">订单系统前端 · Vue3 + Vite + TypeScript · 当前为 Mock 数据，可切换对接后端仓库 test 的 REST API</footer>
  </div>
</template>

<style>
body {
  margin: 0;
  background: #f5f7fa;
  font-family: 'Helvetica Neue', Helvetica, 'PingFang SC', 'Microsoft YaHei', Arial, sans-serif;
  color: #303133;
}
</style>

<style scoped>
.layout {
  min-height: 100vh;
  display: flex;
  flex-direction: column;
}
.topbar {
  background: #fff;
  border-bottom: 1px solid #e4e7ed;
  position: sticky;
  top: 0;
  z-index: 100;
}
.topbar-inner {
  max-width: 1200px;
  margin: 0 auto;
  display: flex;
  align-items: center;
  gap: 24px;
  padding: 0 16px;
}
.brand {
  font-size: 20px;
  font-weight: 700;
  cursor: pointer;
  white-space: nowrap;
}
.nav {
  flex: 1;
  border-bottom: none;
}
.cart-menu {
  display: inline-flex;
  align-items: center;
  gap: 14px;
}
.user {
  font-size: 13px;
  color: #909399;
  white-space: nowrap;
}
.content {
  flex: 1;
  max-width: 1200px;
  width: 100%;
  margin: 0 auto;
  padding: 20px 16px 40px;
  box-sizing: border-box;
}
.footer {
  text-align: center;
  font-size: 12px;
  color: #a8abb2;
  padding: 16px;
}
</style>
