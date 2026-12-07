<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { listGoods } from '@/api/goods'
import { useCartStore } from '@/stores/cart'
import { formatYuan } from '@/utils/format'
import type { Goods } from '@/types'

const router = useRouter()
const cart = useCartStore()
const keyword = ref('')
const loading = ref(false)
const goodsList = ref<Goods[]>([])

async function fetchList() {
  loading.value = true
  try {
    goodsList.value = await listGoods(keyword.value.trim() || undefined)
  } catch (e) {
    ElMessage.error((e as Error).message)
  } finally {
    loading.value = false
  }
}

function addCart(goods: Goods) {
  cart.add(goods, 1)
  ElMessage.success(`已加入购物车：${goods.name}`)
}

onMounted(fetchList)
</script>

<template>
  <div v-loading="loading">
    <div class="toolbar">
      <el-input
        v-model="keyword"
        placeholder="搜索商品，如：键盘 / 手机 / T恤"
        clearable
        class="search"
        @keyup.enter="fetchList"
        @clear="fetchList"
      >
        <template #append>
          <el-button @click="fetchList">搜索</el-button>
        </template>
      </el-input>
      <span class="hint">共 {{ goodsList.length }} 件商品</span>
    </div>
    <el-empty v-if="!loading && goodsList.length === 0" description="没有找到相关商品" />
    <el-row :gutter="16">
      <el-col v-for="goods in goodsList" :key="goods.skuId" :xs="24" :sm="12" :md="8" :lg="6">
        <el-card shadow="hover" class="goods-card" :body-style="{ padding: '14px' }">
          <div class="goods-thumb" @click="router.push(`/goods/${goods.skuId}`)">{{ goods.icon }}</div>
          <h3 class="goods-name" @click="router.push(`/goods/${goods.skuId}`)">{{ goods.name }}</h3>
          <p class="goods-spec">{{ goods.specName }}</p>
          <div class="goods-foot">
            <span class="goods-price">{{ formatYuan(goods.price) }}</span>
            <span class="goods-stock" :class="{ empty: goods.stock <= 0 }">
              {{ goods.stock > 0 ? `库存 ${goods.stock}` : '已售罄' }}
            </span>
          </div>
          <div class="goods-actions">
            <el-button size="small" @click="router.push(`/goods/${goods.skuId}`)">详情</el-button>
            <el-button size="small" type="primary" :disabled="goods.stock <= 0" @click="addCart(goods)">
              加入购物车
            </el-button>
          </div>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<style scoped>
.toolbar {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-bottom: 16px;
}
.search {
  max-width: 420px;
}
.hint {
  font-size: 13px;
  color: #909399;
}
.goods-card {
  margin-bottom: 16px;
}
.goods-thumb {
  height: 110px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 52px;
  background: linear-gradient(135deg, #f3f6ff, #e8f0fe);
  border-radius: 8px;
  cursor: pointer;
}
.goods-name {
  margin: 10px 0 2px;
  font-size: 15px;
  cursor: pointer;
}
.goods-name:hover {
  color: #409eff;
}
.goods-spec {
  margin: 0 0 8px;
  font-size: 12px;
  color: #909399;
}
.goods-foot {
  display: flex;
  justify-content: space-between;
  align-items: baseline;
  margin-bottom: 10px;
}
.goods-price {
  color: #f56c6c;
  font-size: 18px;
  font-weight: 700;
}
.goods-stock {
  font-size: 12px;
  color: #909399;
}
.goods-stock.empty {
  color: #f56c6c;
}
.goods-actions {
  display: flex;
  justify-content: space-between;
}
</style>
