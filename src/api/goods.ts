import type { Goods } from '@/types'
import { USE_MOCK } from './config'
import { request } from './http'
import * as mock from './mock/db'

export async function listGoods(keyword?: string): Promise<Goods[]> {
  if (USE_MOCK) {
    return mock.listGoods(keyword)
  }
  return request<Goods[]>({ method: 'get', url: '/goods', params: { keyword } })
}

export async function getGoods(skuId: string): Promise<Goods> {
  if (USE_MOCK) {
    return mock.getGoods(skuId)
  }
  return request<Goods>({ method: 'get', url: `/goods/${skuId}` })
}
