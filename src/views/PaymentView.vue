<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { getOrder } from '@/api/order'
import { createPayment } from '@/api/pay'
import { formatYuan } from '@/utils/format'
import type { Order, Payment as PaymentInfo } from '@/types'
import OrderStatusTag from '@/components/OrderStatusTag.vue'

const route = useRoute()
const router = useRouter()
const orderNo = String(route.params.orderNo)

const order = ref<Order | null>(null)
const payment = ref<PaymentInfo | null>(null)
const channel = ref<'alipay' | 'wechat'>('alipay')
const paying = ref(false)
const loaded = ref(false)
let pollTimer: number | null = null

async function loadOrder() {
  try {
    order.value = await getOrder(orderNo)
  } catch (e) {
    ElMessage.error((e as Error).message)
  } finally {
    loaded.value = true
  }
}

function stopPolling() {
  if (pollTimer !== null) {
    window.clearInterval(pollTimer)
    pollTimer = null
  }
  paying.value = false
}

function startPolling() {
  pollTimer = window.setInterval(async () => {
    try {
      const current = await getOrder(orderNo)
      order.value = current
      if (current.status === 'PAID') {
        stopPolling()
        ElMessage.success('支付成功')
      } else if (current.status === 'CLOSED') {
        stopPolling()
        ElMessage.error('订单已关闭，无法支付')
      }
    } catch {
      stopPolling()
    }
  }, 800)
}

async function pay() {
  if (!order.value) {
    return
  }
  paying.value = true
  try {
    payment.value = await createPayment(orderNo, channel.value, crypto.randomUUID())
    startPolling()
  } catch (e) {
    stopPolling()
    ElMessage.error((e as Error).message)
  }
}

onMounted(loadOrder)
onUnmounted(stopPolling)
</script>

<template>
  <div class="pay-page" v-loading="!loaded">
    <el-card v-if="order">
      <template #header>订单支付</template>
      <div class="pay-amount">{{ formatYuan(order.payAmount) }}</div>
      <p class="order-meta">
        订单号 {{ order.orderNo }} · {{ order.items.length }} 件商品 ·
        <OrderStatusTag :status="order.status" />
      </p>

      <template v-if="order.status === 'CREATED'">
        <el-divider />
        <div class="channel-row">
          <span class="channel-label">支付渠道</span>
          <el-radio-group v-model="channel" :disabled="paying">
            <el-radio-button value="alipay">支付宝</el-radio-button>
            <el-radio-button value="wechat">微信支付</el-radio-button>
          </el-radio-group>
        </div>
        <el-button type="danger" size="large" class="pay-btn" :loading="paying" @click="pay">
          {{ paying ? '等待支付渠道回调…' : `确认支付 ${formatYuan(order.payAmount)}` }}
        </el-button>
        <p class="hint">
          演示环境：发起后约 2.5 秒模拟渠道异步回调；支付流水号
          <template v-if="payment">{{ payment.payNo }}</template>
          <template v-else>（发起后生成）</template>
        </p>
        <p v-if="paying" class="hint">前端每 0.8 秒轮询订单状态，真实环境应以后端回调 + 对账为准。</p>
      </template>

      <el-result v-else-if="order.status === 'PAID'" icon="success" title="支付成功" sub-title="仓库准备中，稍后自动模拟出库发货">
        <template #extra>
          <el-button type="primary" @click="router.push(`/orders/${order.orderNo}`)">查看订单</el-button>
          <el-button @click="router.push('/orders')">返回订单列表</el-button>
        </template>
      </el-result>

      <el-result v-else icon="warning" title="订单已关闭" sub-title="超时未支付或已取消，库存已释放">
        <template #extra>
          <el-button type="primary" @click="router.push('/goods')">重新选购</el-button>
        </template>
      </el-result>
    </el-card>
    <el-empty v-else-if="loaded" description="订单不存在" />
  </div>
</template>

<style scoped>
.pay-amount {
  font-size: 36px;
  font-weight: 700;
  color: #f56c6c;
  margin: 8px 0 4px;
}
.order-meta {
  color: #909399;
  font-size: 13px;
  margin: 0 0 8px;
}
.channel-row {
  display: flex;
  align-items: center;
  gap: 16px;
  margin-bottom: 20px;
}
.channel-label {
  font-size: 14px;
  color: #606266;
}
.pay-btn {
  width: 280px;
}
.hint {
  margin-top: 12px;
  font-size: 12px;
  color: #909399;
}
</style>
