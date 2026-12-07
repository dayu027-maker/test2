<script setup lang="ts">
import { computed, onMounted, onUnmounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { cancelOrder, confirmReceipt, getOrder, listAftersales } from '@/api/order'
import { formatTime, formatYuan } from '@/utils/format'
import { statusLabel } from '@/utils/status'
import type { AfterSale, Order, OrderStatus } from '@/types'
import OrderStatusTag from '@/components/OrderStatusTag.vue'
import RefundDialog from '@/components/RefundDialog.vue'

const route = useRoute()
const router = useRouter()
const orderNo = String(route.params.orderNo)

const TRANSIENT: OrderStatus[] = ['CREATED', 'PAID', 'REFUNDING']

const order = ref<Order | null>(null)
const aftersales = ref<AfterSale[]>([])
const loaded = ref(false)
const refundVisible = ref(false)
let pollTimer: number | null = null

const stepIndex = computed(() => {
  const status = order.value?.status
  if (status === 'CREATED') {
    return 1
  }
  if (status === 'PAID') {
    return 2
  }
  if (status === 'SHIPPED') {
    return 3
  }
  return 4
})

const showSteps = computed(() => {
  const status = order.value?.status
  return status === 'CREATED' || status === 'PAID' || status === 'SHIPPED' || status === 'COMPLETED'
})

function clearTimer() {
  if (pollTimer !== null) {
    window.clearTimeout(pollTimer)
    pollTimer = null
  }
}

function schedulePoll(status: OrderStatus) {
  clearTimer()
  if (TRANSIENT.includes(status)) {
    pollTimer = window.setTimeout(load, 3000)
  }
}

async function load() {
  try {
    const [o, a] = await Promise.all([getOrder(orderNo), listAftersales(orderNo)])
    order.value = o
    aftersales.value = a
    schedulePoll(o.status)
  } catch (e) {
    ElMessage.error((e as Error).message)
  } finally {
    loaded.value = true
  }
}

async function cancel() {
  try {
    await ElMessageBox.confirm('确定取消该订单吗？锁定库存将被释放。', '取消订单', {
      type: 'warning',
      confirmButtonText: '确定取消',
      cancelButtonText: '再想想'
    })
  } catch {
    return
  }
  try {
    await cancelOrder(orderNo)
    ElMessage.success('订单已取消')
    await load()
  } catch (e) {
    ElMessage.error((e as Error).message)
  }
}

async function receipt() {
  try {
    await ElMessageBox.confirm('确认已收到货？确认后订单完成。', '确认收货', { type: 'info' })
  } catch {
    return
  }
  try {
    await confirmReceipt(orderNo)
    ElMessage.success('已确认收货')
    await load()
  } catch (e) {
    ElMessage.error((e as Error).message)
  }
}

onMounted(load)
onUnmounted(clearTimer)
</script>

<template>
  <div v-loading="!loaded">
  <div v-if="order">
    <h2 class="page-title">
      订单详情
      <OrderStatusTag :status="order.status" />
    </h2>

    <el-card v-if="showSteps" class="block">
      <el-steps :active="stepIndex" align-center finish-status="success" process-status="process">
        <el-step title="提交订单" :description="formatTime(order.createTime)" />
        <el-step title="支付成功" :description="order.payTime ? formatTime(order.payTime) : '待支付'" />
        <el-step title="出库发货" :description="order.shipTime ? formatTime(order.shipTime) : '待发货'" />
        <el-step title="确认收货" :description="order.finishTime ? formatTime(order.finishTime) : '待收货'" />
      </el-steps>
    </el-card>

    <el-card class="block">
      <template #header>商品信息</template>
      <el-table :data="order.items">
        <el-table-column label="商品" min-width="260">
          <template #default="{ row }">
            <span class="item-icon">{{ row.icon }}</span>
            {{ row.goodsName }} <em class="item-spec">{{ row.specName }}</em>
          </template>
        </el-table-column>
        <el-table-column label="单价" width="120">
          <template #default="{ row }">{{ formatYuan(row.price) }}</template>
        </el-table-column>
        <el-table-column prop="quantity" label="数量" width="90" />
        <el-table-column label="小计" width="120">
          <template #default="{ row }">{{ formatYuan(row.price * row.quantity) }}</template>
        </el-table-column>
      </el-table>
    </el-card>

    <div class="two-col">
      <el-card class="block">
        <template #header>收货信息</template>
        <p class="addr-line">{{ order.address.receiverName }} {{ order.address.phone }}</p>
        <p class="addr-line">{{ order.address.province }} {{ order.address.city }} {{ order.address.detail }}</p>
      </el-card>
      <el-card class="block">
        <template #header>金额明细</template>
        <div class="amount-lines">
          <div><span>商品总额</span><span>{{ formatYuan(order.totalAmount) }}</span></div>
          <div><span>优惠</span><span class="minus">-{{ formatYuan(order.discountAmount) }}</span></div>
          <div>
            <span>运费</span>
            <span>{{ order.freight > 0 ? formatYuan(order.freight) : '包邮' }}</span>
          </div>
          <div class="pay-line"><span>实付金额</span><span class="pay-amount">{{ formatYuan(order.payAmount) }}</span></div>
        </div>
      </el-card>
    </div>

    <el-card v-if="aftersales.length > 0" class="block">
      <template #header>售后记录</template>
      <el-table :data="aftersales">
        <el-table-column prop="id" label="售后单号" width="210" />
        <el-table-column label="类型" width="120">
          <template #default="{ row }">{{ row.type === 'REFUND_ONLY' ? '仅退款' : '退货退款' }}</template>
        </el-table-column>
        <el-table-column prop="reason" label="原因" min-width="160" />
        <el-table-column label="状态" width="110">
          <template #default="{ row }">
            <el-tag :type="row.status === 'SUCCESS' ? 'success' : 'danger'" size="small">
              {{ row.status === 'SUCCESS' ? '已退款' : '处理中' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="申请时间" width="180">
          <template #default="{ row }">{{ formatTime(row.createdAt) }}</template>
        </el-table-column>
      </el-table>
    </el-card>

    <el-card class="block">
      <template #header>订单信息</template>
      <el-descriptions :column="2" border size="small">
        <el-descriptions-item label="订单编号">{{ order.orderNo }}</el-descriptions-item>
        <el-descriptions-item label="请求幂等号">{{ order.requestId }}</el-descriptions-item>
        <el-descriptions-item label="创建时间">{{ formatTime(order.createTime) }}</el-descriptions-item>
        <el-descriptions-item label="支付时间">{{ order.payTime ? formatTime(order.payTime) : '-' }}</el-descriptions-item>
        <el-descriptions-item label="发货时间">{{ order.shipTime ? formatTime(order.shipTime) : '-' }}</el-descriptions-item>
        <el-descriptions-item label="完成时间">{{ order.finishTime ? formatTime(order.finishTime) : '-' }}</el-descriptions-item>
      </el-descriptions>
    </el-card>

    <el-card class="block">
      <template #header>状态流转（审计日志）</template>
      <el-timeline>
        <el-timeline-item
          v-for="(log, idx) in order.logs"
          :key="idx"
          :timestamp="formatTime(log.time)"
          placement="top"
          :type="log.to === 'CLOSED' || log.to === 'REFUNDING' ? 'danger' : 'primary'"
        >
          <b>{{ statusLabel(log.to) }}</b>
          <span class="log-reason">{{ log.reason }}</span>
          <span class="log-op">操作方：{{ log.operator }}</span>
        </el-timeline-item>
      </el-timeline>
    </el-card>

    <div class="detail-actions">
      <el-button @click="router.push('/orders')">返回订单列表</el-button>
      <template v-if="order.status === 'CREATED'">
        <el-button @click="cancel">取消订单</el-button>
        <el-button type="warning" @click="router.push(`/pay/${order.orderNo}`)">去支付</el-button>
      </template>
      <el-button v-if="order.status === 'SHIPPED'" type="primary" @click="receipt">确认收货</el-button>
      <el-button
        v-if="order.status === 'PAID' || order.status === 'SHIPPED' || order.status === 'COMPLETED'"
        type="danger"
        plain
        @click="refundVisible = true"
      >
        申请退款
      </el-button>
    </div>

    <RefundDialog v-model="refundVisible" :order-no="order.orderNo" @success="load" />
  </div>
  <el-empty v-else-if="loaded" description="订单不存在或已被删除" />
  </div>
</template>

<style scoped>
.page-title {
  margin: 0 0 16px;
  display: flex;
  align-items: center;
  gap: 10px;
}
.block {
  margin-bottom: 16px;
}
.two-col {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 16px;
}
@media (max-width: 768px) {
  .two-col {
    grid-template-columns: 1fr;
  }
}
.item-icon {
  font-size: 22px;
  margin-right: 8px;
}
.item-spec {
  font-style: normal;
  font-size: 12px;
  color: #909399;
  margin-left: 4px;
}
.addr-line {
  margin: 4px 0;
  font-size: 14px;
}
.amount-lines {
  font-size: 14px;
}
.amount-lines > div {
  display: flex;
  justify-content: space-between;
  padding: 3px 0;
}
.minus {
  color: #67c23a;
}
.pay-line {
  border-top: 1px solid #ebeef5;
  margin-top: 6px;
  padding-top: 8px !important;
}
.pay-amount {
  color: #f56c6c;
  font-size: 20px;
  font-weight: 700;
}
.log-reason {
  color: #606266;
  margin: 0 8px;
}
.log-op {
  color: #909399;
  font-size: 12px;
}
.detail-actions {
  display: flex;
  justify-content: flex-end;
  gap: 4px;
  margin-top: 8px;
}
</style>
