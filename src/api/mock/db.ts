import type {
  Address,
  AfterSale,
  AfterSaleType,
  CartLine,
  Coupon,
  Goods,
  Order,
  OrderItem,
  OrderPreview,
  OrderStatus,
  Payment
} from '@/types'

const STORAGE_KEY = 'order-frontend:mock-db:v1'

const PAY_DELAY_MS = 2500
const SHIP_DELAY_MS = 6000
const REFUND_DELAY_MS = 6000
const PAY_TIMEOUT_MS = 30 * 60 * 1000
const FREE_FREIGHT_THRESHOLD = 9900
const FREIGHT = 1000

const GOODS: Goods[] = [
  { skuId: 'SKU10001', spuId: 'SPU1000', name: '极光智能手机 X5', specName: '12G+256G 曜石黑', price: 299900, stock: 50, icon: '📱', description: '6.7 英寸 2K 直屏，骁龙旗舰芯，5000mAh 大电池，IP68 防尘防水。' },
  { skuId: 'SKU10002', spuId: 'SPU1000', name: '极光智能手机 X5', specName: '12G+512G 雪山白', price: 349900, stock: 30, icon: '📱', description: '同系列大存储版本，徕卡联合调校影像系统。' },
  { skuId: 'SKU20001', spuId: 'SPU2000', name: '降噪蓝牙耳机 Air', specName: '标准版', price: 49900, stock: 120, icon: '🎧', description: '主动降噪 48dB，单次续航 8 小时，低延迟游戏模式。' },
  { skuId: 'SKU30001', spuId: 'SPU3000', name: '机械键盘 K87', specName: '茶轴 / 白光', price: 39900, stock: 80, icon: '⌨️', description: '87 键紧凑布局，Gasket 结构，三模连接。' },
  { skuId: 'SKU30002', spuId: 'SPU3000', name: '机械键盘 K87', specName: '红轴 / RGB', price: 45900, stock: 60, icon: '⌨️', description: '线性红轴，全键热插拔，RGB 灯效。' },
  { skuId: 'SKU40001', spuId: 'SPU4000', name: '27 英寸 2K 显示器 Q27', specName: 'IPS / 100Hz', price: 119900, stock: 40, icon: '🖥️', description: '2560×1440 分辨率，sRGB 100%，Type-C 65W 反向充电。' },
  { skuId: 'SKU50001', spuId: 'SPU5000', name: '大容量保温壶', specName: '1.5L 云雾灰', price: 9900, stock: 200, icon: '🫖', description: '316 不锈钢内胆，24 小时保温，一键出水。' },
  { skuId: 'SKU60001', spuId: 'SPU6000', name: '纯棉短袖 T 恤', specName: '白色 / L', price: 7900, stock: 300, icon: '👕', description: '220g 重磅纯棉，预缩水处理，男女同款。' },
  { skuId: 'SKU70001', spuId: 'SPU7000', name: '轻质跑步鞋', specName: '灰色 / 42', price: 29900, stock: 90, icon: '👟', description: '超临界发泡中底，单只 210g，缓震回弹。' },
  { skuId: 'SKU80001', spuId: 'SPU8000', name: '通勤双肩包', specName: '黑色 25L', price: 19900, stock: 150, icon: '🎒', description: '防泼水面料，15.6 英寸电脑仓，USB 外接充电口。' }
]

const ADDRESSES: Address[] = [
  { id: 'ADDR1', receiverName: '张三', phone: '138****0001', province: '浙江省', city: '杭州市', detail: '西湖区文一西路 1000 号 梦想村 3 栋', isDefault: true },
  { id: 'ADDR2', receiverName: '李四', phone: '139****0002', province: '北京市', city: '北京市', detail: '海淀区中关村大街 1 号 A 座 1801', isDefault: false }
]

const COUPONS: Coupon[] = [
  { id: 'C30OFF199', name: '满 199 减 30', threshold: 19900, discount: 3000 },
  { id: 'C10OFF99', name: '满 99 减 10', threshold: 9900, discount: 1000 }
]

interface MockDb {
  stock: Record<string, number>
  orders: Order[]
  payments: Payment[]
  aftersales: AfterSale[]
}

function seedDb(): MockDb {
  const stock: Record<string, number> = {}
  for (const g of GOODS) {
    stock[g.skuId] = g.stock
  }
  return { stock, orders: [], payments: [], aftersales: [] }
}

function load(): MockDb {
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (raw) {
      return JSON.parse(raw) as MockDb
    }
  } catch {
    // 数据损坏时重置
  }
  return seedDb()
}

const db: MockDb = load()

function save() {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(db))
}

/** 返回深拷贝快照，模拟真实 API：引用变化可触发前端响应式更新 */
function clone<T>(value: T): T {
  return JSON.parse(JSON.stringify(value)) as T
}

function delay(ms = 120): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms + Math.random() * 120))
}

function now(): number {
  return Date.now()
}

function pushLog(order: Order, from: OrderStatus | undefined, to: OrderStatus, operator: string, reason?: string) {
  order.logs.push({ from, to, operator, reason, time: now() })
}

function findOrder(orderNo: string): Order {
  const order = db.orders.find((o) => o.orderNo === orderNo)
  if (!order) {
    throw new Error(`订单不存在：${orderNo}`)
  }
  return order
}

function restoreStock(items: OrderItem[]) {
  for (const item of items) {
    db.stock[item.skuId] = (db.stock[item.skuId] ?? 0) + item.quantity
  }
}

function closeOrder(order: Order, operator: string, reason: string) {
  const from = order.status
  order.status = 'CLOSED'
  order.closeTime = now()
  restoreStock(order.items)
  pushLog(order, from, 'CLOSED', operator, reason)
}

/** 按“当前时间”推进所有异步状态：超时关单、模拟支付回调、出库发货、退款到账 */
function tick() {
  for (const order of db.orders) {
    if (order.status === 'CREATED' && now() - order.createTime > PAY_TIMEOUT_MS) {
      closeOrder(order, 'system', '超时未支付，自动关单并释放库存')
    }
    if (order.status === 'PAID' && order.payTime && now() - order.payTime > SHIP_DELAY_MS) {
      order.status = 'SHIPPED'
      order.shipTime = now()
      pushLog(order, 'PAID', 'SHIPPED', 'warehouse', '仓库出库，已交付承运商')
    }
    if (order.status === 'REFUNDING' && order.refundApplyTime && now() - order.refundApplyTime > REFUND_DELAY_MS) {
      order.status = 'REFUNDED'
      pushLog(order, 'REFUNDING', 'REFUNDED', 'system', '退款原路退回')
      const sale = db.aftersales.find((a) => a.orderNo === order.orderNo && a.status === 'PROCESSING')
      if (sale) {
        sale.status = 'SUCCESS'
        sale.finishedAt = now()
      }
    }
  }
  for (const payment of db.payments) {
    if (payment.status !== 'PENDING') {
      continue
    }
    const order = db.orders.find((o) => o.orderNo === payment.orderNo)
    if (!order) {
      continue
    }
    if (order.status === 'CLOSED') {
      payment.status = 'FAILED'
      continue
    }
    if (order.status === 'CREATED' && now() - payment.createdAt > PAY_DELAY_MS) {
      payment.status = 'SUCCESS'
      order.status = 'PAID'
      order.payTime = now()
      pushLog(order, 'CREATED', 'PAID', 'pay-channel', `支付渠道回调（${payment.channel}）`)
    }
  }
  save()
}

function resolveItems(lines: CartLine[]): OrderItem[] {
  return lines.map((line) => {
    const goods = GOODS.find((g) => g.skuId === line.skuId)
    if (!goods) {
      throw new Error(`商品不存在：${line.skuId}`)
    }
    return {
      skuId: goods.skuId,
      goodsName: goods.name,
      specName: goods.specName,
      price: goods.price,
      quantity: line.quantity,
      refundQuantity: 0,
      icon: goods.icon
    }
  })
}

function calcAmounts(items: OrderItem[], couponId?: string): Pick<Order, 'totalAmount' | 'discountAmount' | 'freight' | 'payAmount'> {
  const totalAmount = items.reduce((sum, i) => sum + i.price * i.quantity, 0)
  let discountAmount = 0
  if (couponId) {
    const coupon = COUPONS.find((c) => c.id === couponId)
    if (!coupon) {
      throw new Error('优惠券无效')
    }
    if (totalAmount < coupon.threshold) {
      throw new Error(`未达到「${coupon.name}」使用门槛`)
    }
    discountAmount = coupon.discount
  }
  const freight = totalAmount - discountAmount >= FREE_FREIGHT_THRESHOLD ? 0 : FREIGHT
  return { totalAmount, discountAmount, freight, payAmount: totalAmount - discountAmount + freight }
}

export async function listGoods(keyword?: string): Promise<Goods[]> {
  await delay()
  tick()
  const kw = keyword?.trim()
  const matched = kw
    ? GOODS.filter((g) => g.name.includes(kw) || g.specName.includes(kw) || g.description.includes(kw))
    : GOODS
  return matched.map((g) => ({ ...g, stock: db.stock[g.skuId] ?? 0 }))
}

export async function getGoods(skuId: string): Promise<Goods> {
  await delay()
  const goods = GOODS.find((g) => g.skuId === skuId)
  if (!goods) {
    throw new Error('商品不存在')
  }
  return { ...goods, stock: db.stock[skuId] ?? 0 }
}

export async function listAddresses(): Promise<Address[]> {
  await delay()
  return clone(ADDRESSES)
}

export async function listCoupons(): Promise<Coupon[]> {
  await delay()
  return clone(COUPONS)
}

export async function previewOrder(lines: CartLine[], couponId?: string): Promise<OrderPreview> {
  await delay()
  const items = resolveItems(lines)
  return { items, ...calcAmounts(items, couponId) }
}

export async function createOrder(requestId: string, lines: CartLine[], addressId: string, couponId?: string): Promise<Order> {
  await delay()
  tick()
  const existing = db.orders.find((o) => o.requestId === requestId)
  if (existing) {
    return clone(existing)
  }
  const items = resolveItems(lines)
  for (const item of items) {
    const stock = db.stock[item.skuId] ?? 0
    if (stock < item.quantity) {
      throw new Error(`「${item.goodsName}」库存不足（剩余 ${stock} 件）`)
    }
  }
  const address = ADDRESSES.find((a) => a.id === addressId)
  if (!address) {
    throw new Error('收货地址不存在')
  }
  for (const item of items) {
    db.stock[item.skuId] -= item.quantity
  }
  const order: Order = {
    orderNo: `ORD${now()}${Math.floor(100 + Math.random() * 900)}`,
    userId: 10001,
    requestId,
    status: 'CREATED',
    ...calcAmounts(items, couponId),
    address,
    items,
    logs: [],
    createTime: now()
  }
  pushLog(order, undefined, 'CREATED', 'user', '下单成功，已锁定库存')
  db.orders.unshift(order)
  save()
  return clone(order)
}

export async function listOrders(): Promise<Order[]> {
  await delay()
  tick()
  return db.orders.map(clone)
}

export async function getOrder(orderNo: string): Promise<Order> {
  await delay()
  tick()
  return clone(findOrder(orderNo))
}

export async function cancelOrder(orderNo: string): Promise<Order> {
  await delay()
  tick()
  const order = findOrder(orderNo)
  if (order.status !== 'CREATED') {
    throw new Error('仅待付款订单可以取消')
  }
  closeOrder(order, 'user', '用户取消订单，库存已释放')
  save()
  return clone(order)
}

export async function confirmReceipt(orderNo: string): Promise<Order> {
  await delay()
  tick()
  const order = findOrder(orderNo)
  if (order.status !== 'SHIPPED') {
    throw new Error('仅待收货订单可以确认收货')
  }
  order.status = 'COMPLETED'
  order.finishTime = now()
  pushLog(order, 'SHIPPED', 'COMPLETED', 'user', '用户确认收货')
  save()
  return clone(order)
}

export async function createPayment(orderNo: string, channel: string, requestId: string): Promise<Payment> {
  await delay()
  tick()
  const order = findOrder(orderNo)
  if (order.status !== 'CREATED') {
    throw new Error(`订单当前状态为 ${order.status}，无法发起支付`)
  }
  const pending = db.payments.find((p) => p.orderNo === orderNo && p.status === 'PENDING')
  if (pending) {
    return clone(pending)
  }
  const payment: Payment = {
    payNo: `PAY${now()}${Math.floor(100 + Math.random() * 900)}`,
    orderNo,
    requestId,
    channel,
    amount: order.payAmount,
    status: 'PENDING',
    createdAt: now()
  }
  db.payments.unshift(payment)
  save()
  return clone(payment)
}

export async function getPayment(payNo: string): Promise<Payment> {
  await delay()
  tick()
  const payment = db.payments.find((p) => p.payNo === payNo)
  if (!payment) {
    throw new Error('支付单不存在')
  }
  return clone(payment)
}

export async function requestRefund(orderNo: string, type: AfterSaleType, reason: string): Promise<Order> {
  await delay()
  tick()
  const order = findOrder(orderNo)
  const refundable: OrderStatus[] = ['PAID', 'SHIPPED', 'COMPLETED']
  if (!refundable.includes(order.status)) {
    throw new Error(`订单当前状态（${order.status}）不支持申请退款`)
  }
  const from = order.status
  order.status = 'REFUNDING'
  order.refundApplyTime = now()
  pushLog(order, from, 'REFUNDING', 'user', `申请退款：${reason}`)
  db.aftersales.unshift({
    id: `AS${now()}${Math.floor(100 + Math.random() * 900)}`,
    orderNo,
    type,
    reason,
    status: 'PROCESSING',
    createdAt: now()
  })
  save()
  return clone(order)
}

export async function listAftersales(orderNo: string): Promise<AfterSale[]> {
  await delay()
  tick()
  return clone(db.aftersales.filter((a) => a.orderNo === orderNo))
}
