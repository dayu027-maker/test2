<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { getGoods } from '@/api/goods'
import { useCartStore } from '@/stores/cart'
import { formatYuan } from '@/utils/format'
import type { Goods } from '@/types'

const route = useRoute()
const router = useRouter()
const cart = useCartStore()
const loading = ref(true)
const goods = ref<Goods | null>(null)
const quantity = ref(1)

onMounted(async () => {
  try {
    goods.value = await getGoods(String(route.params.skuId))
  } catch (e) {
    ElMessage.error((e as Error).message)
  } finally {
    loading.value = false
  }
})

function addCart() {
  if (!goods.value) {
    return
  }
  cart.add(goods.value, quantity.value)
  ElMessage.success('已加入购物车')
}

function buyNow() {
  if (!goods.value) {
    return
  }
  cart.add(goods.value, quantity.value, true)
  router.push('/checkout')
}
</script>

<template>
  <div v-loading="loading">
    <el-breadcrumb separator="/" class="crumb">
      <el-breadcrumb-item :to="{ path: '/goods' }">商品商城</el-breadcrumb-item>
      <el-breadcrumb-item>商品详情</el-breadcrumb-item>
    </el-breadcrumb>
    <el-card v-if="goods" :body-style="{ padding: '24px' }">
      <div class="detail">
        <div class="thumb">{{ goods.icon }}</div>
        <div class="info">
          <h2>{{ goods.name }}</h2>
          <p class="spec">规格：{{ goods.specName }}</p>
          <p class="desc">{{ goods.description }}</p>
          <div class="price-panel">
            <div class="price">{{ formatYuan(goods.price) }}</div>
            <div class="stock">
              <span>{{ goods.stock > 0 ? `库存 ${goods.stock} 件` : '已售罄' }}</span>
              <span class="sku">{{ goods.skuId }}</span>
            </div>
          </div>
          <div class="actions">
            <span class="qty-label">数量</span>
            <el-input-number v-model="quantity" :min="1" :max="Math.max(goods.stock, 1)" />
            <el-button type="warning" :disabled="goods.stock <= 0" @click="addCart">加入购物车</el-button>
            <el-button type="danger" :disabled="goods.stock <= 0" @click="buyNow">立即购买</el-button>
          </div>
        </div>
      </div>
    </el-card>
    <el-empty v-else-if="!loading" description="商品不存在" />
  </div>
</template>

<style scoped>
.crumb {
  margin-bottom: 16px;
}
.detail {
  display: flex;
  gap: 32px;
  flex-wrap: wrap;
}
.thumb {
  width: 300px;
  height: 300px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 120px;
  background: linear-gradient(135deg, #f3f6ff, #e8f0fe);
  border-radius: 12px;
}
.info {
  flex: 1;
  min-width: 300px;
}
.info h2 {
  margin: 0 0 8px;
}
.spec {
  color: #606266;
  margin: 0 0 12px;
}
.desc {
  color: #909399;
  font-size: 13px;
  line-height: 1.7;
  margin: 0 0 16px;
}
.price-panel {
  background: #fff8f6;
  border-radius: 8px;
  padding: 14px 18px;
  margin-bottom: 20px;
}
.price {
  font-size: 30px;
  font-weight: 700;
  color: #f56c6c;
}
.stock {
  margin-top: 6px;
  font-size: 13px;
  color: #909399;
  display: flex;
  justify-content: space-between;
}
.sku {
  font-size: 12px;
}
.actions {
  display: flex;
  align-items: center;
  gap: 14px;
  flex-wrap: wrap;
}
.qty-label {
  font-size: 14px;
  color: #606266;
}
</style>
