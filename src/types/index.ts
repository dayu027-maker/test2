export type OrderStatus =
  | 'CREATED'
  | 'PAID'
  | 'SHIPPED'
  | 'COMPLETED'
  | 'CLOSED'
  | 'REFUNDING'
  | 'REFUNDED'

export interface ApiResponse<T> {
  code: number
  message: string
  data: T
}

export interface Goods {
  skuId: string
  spuId: string
  name: string
  specName: string
  price: number
  stock: number
  icon: string
  description: string
}

export interface Address {
  id: string
  receiverName: string
  phone: string
  province: string
  city: string
  detail: string
  isDefault: boolean
}

export interface Coupon {
  id: string
  name: string
  threshold: number
  discount: number
}

export interface CartLine {
  skuId: string
  quantity: number
}

export interface OrderItem {
  skuId: string
  goodsName: string
  specName: string
  price: number
  quantity: number
  refundQuantity: number
  icon: string
}

export interface OrderStatusLog {
  from?: OrderStatus
  to: OrderStatus
  operator: string
  reason?: string
  time: number
}

export interface Order {
  orderNo: string
  userId: number
  requestId: string
  status: OrderStatus
  totalAmount: number
  discountAmount: number
  freight: number
  payAmount: number
  address: Address
  items: OrderItem[]
  logs: OrderStatusLog[]
  createTime: number
  payTime?: number
  shipTime?: number
  finishTime?: number
  closeTime?: number
  refundApplyTime?: number
}

export interface OrderPreview {
  items: OrderItem[]
  totalAmount: number
  discountAmount: number
  freight: number
  payAmount: number
}

export interface Payment {
  payNo: string
  orderNo: string
  requestId: string
  channel: string
  amount: number
  status: 'PENDING' | 'SUCCESS' | 'FAILED'
  createdAt: number
}

export type AfterSaleType = 'REFUND_ONLY' | 'RETURN_REFUND'

export interface AfterSale {
  id: string
  orderNo: string
  type: AfterSaleType
  reason: string
  status: 'PROCESSING' | 'SUCCESS'
  createdAt: number
  finishedAt?: number
}

export interface CartItem extends Goods {
  quantity: number
  selected: boolean
}
