<script setup lang="ts">
import { computed, onMounted, ref, watch } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { createOrder, listAddresses, listCoupons, previewOrder } from '@/api/order'
import { useCartStore } from '@/stores/cart'
import { formatYuan } from '@/utils/format'
import type { Address, Coupon, OrderPreview } from '@/types'

const router = useRouter()
const cart = useCartStore()

const lines = computed(() => cart.selectedItems.map((i) => ({ skuId: i.skuId, quantity: i.quantity })))
const linesKey = computed(() => JSON.stringify(lines.value))

const addresses = ref<Address[]>([])
const coupons = ref<Coupon[]>([])
const addressId = ref('')
const couponId = ref('')
const preview = ref<OrderPreview | null>(null)
const submitting = ref(false)

async function refreshPreview() {
  if (lines.value.length === 0) {
    preview.value = null
    return
  }
  try {
    preview.value = await previewOrder(lines.value, couponId.value || undefined)
  } catch (e) {
    preview.value = null
    ElMessage.error((e as Error).message)
  }
}

function couponUsable(c: Coupon): boolean {
  return cart.selectedAmount >= c.threshold
}

onMounted(async () => {
  if (cart.selectedItems.length === 0) {
    ElMessage.warning('购物车没有勾选的商品')
    router.replace('/cart')
    return
  }
  const [addrList, couponList] = await Promise.all([listAddresses(), listCoupons()])
  addresses.value = addrList
  coupons.value = couponList
  addressId.value = addrList.find((a) => a.isDefault)?.id || addrList[0]?.id || ''
  await refreshPreview()
})

watch(linesKey, refreshPreview)
watch(couponId, refreshPreview)

async function submit() {
  if (!addressId.value) {
    ElMessage.warning('请选择收货地址')
    return
  }
  submitting.value = true
  try {
    const order = await createOrder(
      crypto.randomUUID(),
      lines.value,
      addressId.value,
      couponId.value || undefined
    )
    cart.removeMany(lines.value.map((l) => l.skuId))
    ElMessage.success('下单成功，请在 30 分钟内完成支付')
    router.replace(`/pay/${order.orderNo}`)
  } catch (e) {
    ElMessage.error((e as Error).message)
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <div class="checkout">
    <h2 class="page-title">确认订单</h2>

    <el-card class="block">
      <template #header>收货地址</template>
      <div class="addr-list">
        <div
          v-for="addr in addresses"
          :key="addr.id"
          :class="['addr', { active: addr.id === addressId }]"
          @click="addressId = addr.id"
        >
          <div class="addr-line1">
            <strong>{{ addr.receiverName }}</strong>
            <span>{{ addr.phone }}</span>
            <el-tag v-if="addr.isDefault" size="small" type="success">默认</el-tag>
          </div>
          <div class="addr-detail">{{ addr.province }} {{ addr.city }} · {{ addr.detail }}</div>
        </div>
      </div>
    </el-card>

    <el-card class="block">
      <template #header>商品清单</template>
      <div v-for="item in preview?.items || []" :key="item.skuId" class="item-row">
        <span class="item-icon">{{ item.icon }}</span>
        <span class="item-name">
          {{ item.goodsName }}
          <em>{{ item.specName }}</em>
        </span>
        <span class="item-price">{{ formatYuan(item.price) }} × {{ item.quantity }}</span>
        <span class="item-amount">{{ formatYuan(item.price * item.quantity) }}</span>
      </div>
    </el-card>

    <el-card class="block">
      <template #header>优惠券与金额</template>
      <el-select v-model="couponId" placeholder="不使用优惠券" clearable class="coupon-select">
        <el-option
          v-for="c in coupons"
          :key="c.id"
          :label="c.name"
          :value="c.id"
          :disabled="!couponUsable(c)"
        />
      </el-select>
      <div v-if="preview" class="amount-lines">
        <div>
          <span>商品总额</span>
          <span>{{ formatYuan(preview.totalAmount) }}</span>
        </div>
        <div>
          <span>优惠</span>
          <span class="minus">-{{ formatYuan(preview.discountAmount) }}</span>
        </div>
        <div>
          <span>运费</span>
          <span>{{ preview.freight > 0 ? formatYuan(preview.freight) : '包邮' }}</span>
        </div>
        <div class="pay-line">
          <span>应付金额</span>
          <span class="pay-amount">{{ formatYuan(preview.payAmount) }}</span>
        </div>
      </div>
      <p class="freight-tip">运费规则：应付商品金额（扣优惠后）满 99 元包邮，否则收 10 元</p>
    </el-card>

    <div class="submit-bar">
      <el-button
        type="danger"
        size="large"
        :loading="submitting"
        :disabled="!preview || !addressId"
        @click="submit"
      >
        提交订单
        <template v-if="preview">（{{ formatYuan(preview.payAmount) }}）</template>
      </el-button>
    </div>
  </div>
</template>

<style scoped>
.page-title {
  margin: 0 0 16px;
}
.block {
  margin-bottom: 16px;
}
.addr-list {
  display: flex;
  gap: 16px;
  flex-wrap: wrap;
}
.addr {
  border: 1px solid #dcdfe6;
  border-radius: 8px;
  padding: 12px 16px;
  min-width: 280px;
  cursor: pointer;
}
.addr.active {
  border-color: #f56c6c;
  background: #fff8f6;
}
.addr-line1 {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 6px;
}
.addr-detail {
  font-size: 13px;
  color: #606266;
}
.item-row {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 8px 0;
  border-bottom: 1px dashed #ebeef5;
  font-size: 14px;
}
.item-row:last-child {
  border-bottom: none;
}
.item-icon {
  font-size: 26px;
}
.item-name {
  flex: 1;
}
.item-name em {
  font-style: normal;
  color: #909399;
  font-size: 12px;
  margin-left: 6px;
}
.item-price {
  color: #606266;
  min-width: 130px;
  text-align: right;
}
.item-amount {
  min-width: 90px;
  text-align: right;
  font-weight: 600;
}
.coupon-select {
  width: 260px;
  margin-bottom: 14px;
}
.amount-lines {
  max-width: 380px;
  margin-left: auto;
  font-size: 14px;
}
.amount-lines > div {
  display: flex;
  justify-content: space-between;
  padding: 4px 0;
}
.minus {
  color: #67c23a;
}
.pay-line {
  border-top: 1px solid #ebeef5;
  margin-top: 6px;
  padding-top: 10px !important;
}
.pay-amount {
  color: #f56c6c;
  font-size: 22px;
  font-weight: 700;
}
.freight-tip {
  font-size: 12px;
  color: #909399;
  margin: 10px 0 0;
}
.submit-bar {
  display: flex;
  justify-content: flex-end;
}
</style>
