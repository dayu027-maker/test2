<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { cancelOrder, confirmReceipt, listOrders } from '@/api/order'
import { formatTime, formatYuan } from '@/utils/format'
import type { Order, OrderStatus } from '@/types'
import OrderStatusTag from '@/components/OrderStatusTag.vue'
import RefundDialog from '@/components/RefundDialog.vue'

const router = useRouter()
const loading = ref(false)
const orders = ref<Order[]>([])
const tab = ref<'ALL' | 'AFTERSALE' | OrderStatus>('ALL')
const refundVisible = ref(false)
const refundOrderNo = ref('')

const TABS: Array<{ key: 'ALL' | 'AFTERSALE' | OrderStatus; label: string }> = [
  { key: 'ALL', label: '全部' },
  { key: 'CREATED', label: '待付款' },
  { key: 'PAID', label: '待发货' },
  { key: 'SHIPPED', label: '待收货' },
  { key: 'COMPLETED', label: '已完成' },
  { key: 'CLOSED', label: '已关闭' },
  { key: 'AFTERSALE', label: '退款/售后' }
]

const filtered = computed(() => {
  if (tab.value === 'ALL') {
    return orders.value
  }
  if (tab.value === 'AFTERSALE') {
    return orders.value.filter((o) => o.status === 'REFUNDING' || o.status === 'REFUNDED')
  }
  return orders.value.filter((o) => o.status === tab.value)
})

async function fetchOrders() {
  loading.value = true
  try {
    orders.value = await listOrders()
  } catch (e) {
    ElMessage.error((e as Error).message)
  } finally {
    loading.value = false
  }
}

async function cancel(order: Order) {
  try {
    await ElMessageBox.confirm(`确定取消订单 ${order.orderNo} 吗？锁定库存将被释放。`, '取消订单', {
      type: 'warning',
      confirmButtonText: '确定取消',
      cancelButtonText: '再想想'
    })
  } catch {
    return
  }
  try {
    await cancelOrder(order.orderNo)
    ElMessage.success('订单已取消')
    await fetchOrders()
  } catch (e) {
    ElMessage.error((e as Error).message)
  }
}

async function receipt(order: Order) {
  try {
    await ElMessageBox.confirm('确认已收到货？确认后订单完成。', '确认收货', { type: 'info' })
  } catch {
    return
  }
  try {
    await confirmReceipt(order.orderNo)
    ElMessage.success('已确认收货')
    await fetchOrders()
  } catch (e) {
    ElMessage.error((e as Error).message)
  }
}

function openRefund(orderNo: string) {
  refundOrderNo.value = orderNo
  refundVisible.value = true
}

onMounted(fetchOrders)
</script>

<template>
  <div>
    <h2 class="page-title">我的订单</h2>
    <el-tabs v-model="tab">
      <el-tab-pane v-for="t in TABS" :key="t.key" :label="t.label" :name="t.key" />
    </el-tabs>
    <div v-loading="loading">
      <el-empty v-if="!loading && filtered.length === 0" description="该状态下暂无订单" :image-size="80">
        <el-button type="primary" @click="router.push('/goods')">去逛逛</el-button>
      </el-empty>
      <el-card v-for="order in filtered" :key="order.orderNo" class="order-card">
        <div class="order-head">
          <span class="order-no">订单号 {{ order.orderNo }}</span>
          <span class="order-time">{{ formatTime(order.createTime) }}</span>
          <OrderStatusTag :status="order.status" />
        </div>
        <div class="order-items" @click="router.push(`/orders/${order.orderNo}`)">
          <span v-for="item in order.items" :key="item.skuId" class="order-item">
            {{ item.icon }} {{ item.goodsName }} <em>{{ item.specName }}</em> ×{{ item.quantity }}
          </span>
        </div>
        <div class="order-foot">
          <span class="order-total">
            实付 <b>{{ formatYuan(order.payAmount) }}</b>
          </span>
          <div class="order-actions">
            <el-button size="small" @click="router.push(`/orders/${order.orderNo}`)">详情</el-button>
            <el-button
              v-if="order.status === 'CREATED'"
              size="small"
              @click="cancel(order)"
            >
              取消订单
            </el-button>
            <el-button
              v-if="order.status === 'CREATED'"
              size="small"
              type="warning"
              @click="router.push(`/pay/${order.orderNo}`)"
            >
              去支付
            </el-button>
            <el-button
              v-if="order.status === 'SHIPPED'"
              size="small"
              type="primary"
              @click="receipt(order)"
            >
              确认收货
            </el-button>
            <el-button
              v-if="order.status === 'PAID' || order.status === 'SHIPPED' || order.status === 'COMPLETED'"
              size="small"
              type="danger"
              plain
              @click="openRefund(order.orderNo)"
            >
              申请退款
            </el-button>
          </div>
        </div>
      </el-card>
    </div>
    <RefundDialog v-model="refundVisible" :order-no="refundOrderNo" @success="fetchOrders" />
  </div>
</template>

<style scoped>
.page-title {
  margin: 0 0 8px;
}
.order-card {
  margin-bottom: 14px;
}
.order-head {
  display: flex;
  align-items: center;
  gap: 16px;
  font-size: 13px;
  color: #909399;
  border-bottom: 1px solid #f0f2f5;
  padding-bottom: 10px;
}
.order-no {
  font-weight: 600;
  color: #606266;
}
.order-head .el-tag {
  margin-left: auto;
}
.order-items {
  display: flex;
  flex-wrap: wrap;
  gap: 10px 26px;
  padding: 12px 0;
  cursor: pointer;
  font-size: 14px;
}
.order-item em {
  font-style: normal;
  font-size: 12px;
  color: #909399;
  margin-left: 4px;
}
.order-foot {
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-top: 1px solid #f0f2f5;
  padding-top: 10px;
}
.order-total b {
  color: #f56c6c;
  font-size: 17px;
}
.order-actions {
  display: flex;
  gap: 4px;
}
</style>
