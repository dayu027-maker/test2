<script setup lang="ts">
import { ref } from 'vue'
import { ElMessage } from 'element-plus'
import { requestRefund } from '@/api/order'
import type { AfterSaleType } from '@/types'

const visible = defineModel<boolean>({ required: true })
const props = defineProps<{ orderNo: string }>()
const emit = defineEmits<{ success: [] }>()

const REASONS = [
  '不想要了 / 改变主意',
  '多拍 / 错拍 / 漏拍',
  '包装破损 / 少件',
  '商品质量问题',
  '物流速度太慢'
]

const type = ref<AfterSaleType>('REFUND_ONLY')
const reason = ref(REASONS[0])
const submitting = ref(false)

async function submit() {
  submitting.value = true
  try {
    await requestRefund(props.orderNo, type.value, reason.value)
    ElMessage.success('退款申请已提交，预计数秒内到账（模拟）')
    visible.value = false
    emit('success')
  } catch (e) {
    ElMessage.error((e as Error).message)
  } finally {
    submitting.value = false
  }
}
</script>

<template>
  <el-dialog v-model="visible" title="申请退款" width="460px">
    <el-form label-width="72px">
      <el-form-item label="类型">
        <el-radio-group v-model="type">
          <el-radio value="REFUND_ONLY">仅退款</el-radio>
          <el-radio value="RETURN_REFUND">退货退款</el-radio>
        </el-radio-group>
      </el-form-item>
      <el-form-item label="原因">
        <el-select v-model="reason" style="width: 100%">
          <el-option v-for="r in REASONS" :key="r" :label="r" :value="r" />
        </el-select>
      </el-form-item>
    </el-form>
    <template #footer>
      <el-button @click="visible = false">取消</el-button>
      <el-button type="primary" :loading="submitting" @click="submit">提交申请</el-button>
    </template>
  </el-dialog>
</template>
