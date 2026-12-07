<script setup lang="ts">
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { useCartStore } from '@/stores/cart'
import { formatYuan } from '@/utils/format'
import type { CartItem } from '@/types'

const router = useRouter()
const cart = useCartStore()

function checkout() {
  if (cart.selectedItems.length === 0) {
    ElMessage.warning('请先勾选要结算的商品')
    return
  }
  router.push('/checkout')
}
</script>

<template>
  <div>
    <h2 class="page-title">购物车</h2>
    <el-card v-if="cart.items.length > 0" :body-style="{ padding: '0' }">
      <el-table :data="cart.items" :show-header="true">
        <el-table-column width="52" align="center">
          <template #header>
            <el-checkbox v-model="cart.allSelected" />
          </template>
          <template #default="{ row }">
            <el-checkbox
              :model-value="row.selected"
              @change="(val: string | number | boolean) => cart.toggle((row as CartItem).skuId, Boolean(val))"
            />
          </template>
        </el-table-column>
        <el-table-column label="商品" min-width="280">
          <template #default="{ row }">
            <div class="goods-cell" @click="router.push(`/goods/${row.skuId}`)">
              <span class="goods-icon">{{ row.icon }}</span>
              <div>
                <div class="goods-name">{{ row.goodsName ?? row.name }}</div>
                <div class="goods-spec">{{ row.specName }}</div>
              </div>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="单价" width="120">
          <template #default="{ row }">
            <span class="price">{{ formatYuan(row.price) }}</span>
          </template>
        </el-table-column>
        <el-table-column label="数量" width="170" align="center">
          <template #default="{ row }">
            <el-input-number
              :model-value="row.quantity"
              :min="1"
              :max="row.stock"
              size="small"
              @change="(val: number | undefined) => cart.setQuantity(row.skuId, val ?? 1)"
            />
          </template>
        </el-table-column>
        <el-table-column label="小计" width="120">
          <template #default="{ row }">
            <span class="price">{{ formatYuan(row.price * row.quantity) }}</span>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="90" align="center">
          <template #default="{ row }">
            <el-button size="small" text type="danger" @click="cart.remove(row.skuId)">移除</el-button>
          </template>
        </el-table-column>
      </el-table>
      <div class="settle-bar">
        <span>已选 {{ cart.selectedItems.length }} 款（{{ cart.selectedItems.reduce((s, i) => s + i.quantity, 0) }} 件）</span>
        <span class="settle-amount">
          合计：<b>{{ formatYuan(cart.selectedAmount) }}</b>
          <em>（未含优惠与运费，以结算页为准）</em>
        </span>
        <el-button type="danger" size="large" @click="checkout">去结算</el-button>
      </div>
    </el-card>
    <el-card v-else>
      <el-empty description="购物车还是空的" :image-size="90">
        <el-button type="primary" @click="router.push('/goods')">去逛逛</el-button>
      </el-empty>
    </el-card>
  </div>
</template>

<style scoped>
.page-title {
  margin: 0 0 16px;
}
.goods-cell {
  display: flex;
  align-items: center;
  gap: 12px;
  cursor: pointer;
}
.goods-icon {
  font-size: 34px;
  width: 52px;
  height: 52px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: #f5f7fa;
  border-radius: 8px;
}
.goods-name {
  font-weight: 600;
}
.goods-name:hover {
  color: #409eff;
}
.goods-spec {
  font-size: 12px;
  color: #909399;
}
.price {
  color: #f56c6c;
  font-weight: 600;
}
.settle-bar {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 20px;
  padding: 14px 20px;
  border-top: 1px solid #ebeef5;
  font-size: 14px;
}
.settle-amount b {
  color: #f56c6c;
  font-size: 20px;
}
.settle-amount em {
  font-style: normal;
  font-size: 12px;
  color: #909399;
}
</style>
