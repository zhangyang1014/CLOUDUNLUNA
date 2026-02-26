<template>
  <el-dialog
    v-model="visible"
    title="音频播放器"
    width="600px"
    :close-on-click-modal="false"
    @close="handleClose"
  >
    <div class="audio-player-dialog">
      <div ref="audioContainer" class="audio-container"></div>
    </div>
  </el-dialog>
</template>

<script setup>
import { ref, watch, onMounted, onUnmounted, nextTick } from 'vue'

const props = defineProps({
  modelValue: {
    type: Boolean,
    default: false
  },
  audioElement: {
    type: HTMLAudioElement,
    default: null
  }
})

const emit = defineEmits(['update:modelValue', 'close'])

const visible = ref(props.modelValue)
const audioContainer = ref(null)

watch(() => props.modelValue, (newVal) => {
  visible.value = newVal
  if (newVal) {
    // 弹框打开时，挂载audio元素
    nextTick(() => {
      mountAudioElement()
    })
  }
})

watch(() => props.audioElement, () => {
  if (visible.value) {
    mountAudioElement()
  }
})

const mountAudioElement = () => {
  if (!audioContainer.value) return
  
  // 清空容器
  audioContainer.value.innerHTML = ''
  
  // 如果有audio元素，挂载到容器中
  if (props.audioElement) {
    // 确保audio元素可见且有controls
    props.audioElement.controls = true
    props.audioElement.style.width = '100%'
    props.audioElement.style.display = 'block'
    
    // 如果audio元素已经在DOM中，先移除
    if (props.audioElement.parentNode) {
      props.audioElement.parentNode.removeChild(props.audioElement)
    }
    
    // 添加到容器
    audioContainer.value.appendChild(props.audioElement)
  }
}

const handleClose = () => {
  visible.value = false
  emit('update:modelValue', false)
  emit('close')
}

onMounted(() => {
  if (visible.value) {
    mountAudioElement()
  }
})
</script>

<style scoped>
.audio-player-dialog {
  padding: 20px;
}

.audio-container {
  width: 100%;
  display: flex;
  justify-content: center;
  align-items: center;
}

:deep(.el-dialog) {
  border-radius: 12px;
  overflow: hidden;
  box-shadow: 0 12px 48px rgba(0, 0, 0, 0.15);
}

:deep(.el-dialog__header) {
  padding: 24px 28px 20px;
  background: linear-gradient(135deg, #f8f9fa 0%, #ffffff 100%);
  border-bottom: 1px solid #ebeef5;
  margin: 0;
}

:deep(.el-dialog__title) {
  font-size: 20px;
  font-weight: 600;
  color: #303133;
  letter-spacing: 0.5px;
}

:deep(.el-dialog__headerbtn) {
  top: 24px;
  right: 28px;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  transition: all 0.2s ease;
}

:deep(.el-dialog__headerbtn:hover) {
  background-color: #f5f7fa;
  transform: rotate(90deg);
}

:deep(.el-dialog__close) {
  font-size: 18px;
  color: #909399;
  transition: color 0.2s ease;
}

:deep(.el-dialog__close:hover) {
  color: #409eff;
}

:deep(.el-dialog__body) {
  padding: 32px 28px;
  background: #ffffff;
}
</style>

