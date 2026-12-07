<script setup lang="ts">
import { computed } from 'vue'
import type { OrderStatus } from '@/types'
import { ORDER_STATUS_LABELS } from '@/utils/status'

const props = defineProps<{ status: OrderStatus }>()

const TAG_TYPES: Record<OrderStatus, 'primary' | 'success' | 'warning' | 'info' | 'danger'> = {
  CREATED: 'warning',
  PAID: 'primary',
  SHIPPED: 'primary',
  COMPLETED: 'success',
  CLOSED: 'info',
  REFUNDING: 'danger',
  REFUNDED: 'info'
}

const label = computed(() => ORDER_STATUS_LABELS[props.status])
const tagType = computed(() => TAG_TYPES[props.status])
</script>

<template>
  <el-tag :type="tagType" effect="light" size="small">{{ label }}</el-tag>
</template>
