import type { Payment } from '@/types'
import { USE_MOCK } from './config'
import { request } from './http'
import * as mock from './mock/db'

export async function createPayment(orderNo: string, channel: string, requestId: string): Promise<Payment> {
  if (USE_MOCK) {
    return mock.createPayment(orderNo, channel, requestId)
  }
  return request<Payment>({ method: 'post', url: '/payments', data: { orderNo, channel, requestId } })
}

export async function getPayment(payNo: string): Promise<Payment> {
  if (USE_MOCK) {
    return mock.getPayment(payNo)
  }
  return request<Payment>({ method: 'get', url: `/payments/${payNo}` })
}
