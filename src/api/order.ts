import type { Address, AfterSale, AfterSaleType, CartLine, Coupon, Order, OrderPreview } from '@/types'
import { USE_MOCK } from './config'
import { request } from './http'
import * as mock from './mock/db'

export async function listAddresses(): Promise<Address[]> {
  if (USE_MOCK) {
    return mock.listAddresses()
  }
  return request<Address[]>({ method: 'get', url: '/addresses' })
}

export async function listCoupons(): Promise<Coupon[]> {
  if (USE_MOCK) {
    return mock.listCoupons()
  }
  return request<Coupon[]>({ method: 'get', url: '/coupons' })
}

export async function previewOrder(lines: CartLine[], couponId?: string): Promise<OrderPreview> {
  if (USE_MOCK) {
    return mock.previewOrder(lines, couponId)
  }
  return request<OrderPreview>({ method: 'post', url: '/orders/preview', data: { lines, couponId } })
}

export async function createOrder(
  requestId: string,
  lines: CartLine[],
  addressId: string,
  couponId?: string
): Promise<Order> {
  if (USE_MOCK) {
    return mock.createOrder(requestId, lines, addressId, couponId)
  }
  return request<Order>({ method: 'post', url: '/orders', data: { requestId, lines, addressId, couponId } })
}

export async function listOrders(): Promise<Order[]> {
  if (USE_MOCK) {
    return mock.listOrders()
  }
  return request<Order[]>({ method: 'get', url: '/orders' })
}

export async function getOrder(orderNo: string): Promise<Order> {
  if (USE_MOCK) {
    return mock.getOrder(orderNo)
  }
  return request<Order>({ method: 'get', url: `/orders/${orderNo}` })
}

export async function cancelOrder(orderNo: string): Promise<Order> {
  if (USE_MOCK) {
    return mock.cancelOrder(orderNo)
  }
  return request<Order>({ method: 'post', url: `/orders/${orderNo}/cancel` })
}

export async function confirmReceipt(orderNo: string): Promise<Order> {
  if (USE_MOCK) {
    return mock.confirmReceipt(orderNo)
  }
  return request<Order>({ method: 'post', url: `/orders/${orderNo}/confirm-receipt` })
}

export async function requestRefund(orderNo: string, type: AfterSaleType, reason: string): Promise<Order> {
  if (USE_MOCK) {
    return mock.requestRefund(orderNo, type, reason)
  }
  return request<Order>({ method: 'post', url: '/aftersales', data: { orderNo, type, reason } })
}

export async function listAftersales(orderNo: string): Promise<AfterSale[]> {
  if (USE_MOCK) {
    return mock.listAftersales(orderNo)
  }
  return request<AfterSale[]>({ method: 'get', url: '/aftersales', params: { orderNo } })
}
