import { computed, ref } from 'vue'
import { defineStore } from 'pinia'
import type { CartItem, Goods } from '@/types'

const STORAGE_KEY = 'order-frontend:cart:v1'

function loadCart(): CartItem[] {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]') as CartItem[]
  } catch {
    return []
  }
}

export const useCartStore = defineStore('cart', () => {
  const items = ref<CartItem[]>(loadCart())

  const count = computed(() => items.value.reduce((sum, i) => sum + i.quantity, 0))
  const selectedItems = computed(() => items.value.filter((i) => i.selected))
  const selectedAmount = computed(() =>
    selectedItems.value.reduce((sum, i) => sum + i.price * i.quantity, 0)
  )
  const allSelected = computed({
    get: () => items.value.length > 0 && items.value.every((i) => i.selected),
    set: (val: boolean) => {
      items.value.forEach((i) => {
        i.selected = val
      })
      persist()
    }
  })

  function persist() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(items.value))
  }

  function add(goods: Goods, quantity = 1, exclusive = false) {
    const exist = items.value.find((i) => i.skuId === goods.skuId)
    if (exist) {
      exist.quantity += quantity
      exist.selected = true
    } else {
      items.value.push({ ...goods, quantity, selected: true })
    }
    if (exclusive) {
      items.value.forEach((i) => {
        i.selected = i.skuId === goods.skuId
      })
    }
    persist()
  }

  function setQuantity(skuId: string, quantity: number) {
    const item = items.value.find((i) => i.skuId === skuId)
    if (item) {
      item.quantity = Math.max(1, quantity)
      persist()
    }
  }

  function remove(skuId: string) {
    items.value = items.value.filter((i) => i.skuId !== skuId)
    persist()
  }

  function removeMany(skuIds: string[]) {
    items.value = items.value.filter((i) => !skuIds.includes(i.skuId))
    persist()
  }

  function toggle(skuId: string, selected: boolean) {
    const item = items.value.find((i) => i.skuId === skuId)
    if (item) {
      item.selected = selected
      persist()
    }
  }

  return {
    items,
    count,
    selectedItems,
    selectedAmount,
    allSelected,
    add,
    setQuantity,
    remove,
    removeMany,
    toggle
  }
})
