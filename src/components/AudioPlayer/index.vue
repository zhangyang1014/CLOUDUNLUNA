<template>
  <div class="audio-player">
    <div class="audio-controls">
      <!-- 播放/暂停按钮 -->
      <el-button
        :icon="isPlaying ? VideoPause : VideoPlay"
        circle
        size="large"
        type="primary"
        @click="togglePlay"
        :loading="isLoading"
        class="play-button"
      />
      
      <!-- 进度条和缓冲提示 -->
      <div class="progress-container">
        <el-slider
          v-model="displayProgress"
          :max="duration"
          :step="0.1"
          :show-tooltip="true"
          :format-tooltip="formatTime"
          @input="handleSeekInput"
          @change="handleSeek"
          :disabled="duration === 0"
          class="progress-slider"
        />
        <div class="time-display">
          <div v-if="isBuffering" class="status-text">
            <el-icon class="loading-icon"><Loading /></el-icon>
            <span>缓冲中...</span>
          </div>
          <span class="current-time">{{ formatTime(displayCurrentTime) }}</span>
          <span class="separator">/</span>
          <span class="total-time">{{ formatTime(duration) }}</span>
        </div>
        <!-- 缓冲中提示放在这里 -->

      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, watch, computed } from 'vue'
import { VideoPlay, VideoPause, Loading } from '@element-plus/icons-vue'

const props = defineProps({
  isPlaying: {
    type: Boolean,
    default: false
  },
  isLoading: {
    type: Boolean,
    default: false
  },
  isBuffering: {
    type: Boolean,
    default: false
  },
  currentTime: {
    type: Number,
    default: 0
  },
  duration: {
    type: Number,
    default: 0
  }
})

const emit = defineEmits(['play', 'pause', 'seek'])

// 使用计算属性来稳定显示的时间，避免跳动
const displayCurrentTime = computed(() => {
  if (!props.currentTime || isNaN(props.currentTime)) {
    return 0
  }
  // 四舍五入到整数秒，避免小数跳动
  return Math.round(props.currentTime)
})

const displayProgress = ref(0)

// 使用防抖更新进度条，避免频繁更新导致跳动
let progressUpdateTimer = null
let isDragging = false
watch(() => props.currentTime, (newTime) => {
  // 如果正在拖动，不更新进度条（避免拖动时被覆盖）
  if (isDragging) {
    return
  }
  if (progressUpdateTimer) {
    clearTimeout(progressUpdateTimer)
  }
  progressUpdateTimer = setTimeout(() => {
    displayProgress.value = newTime || 0
  }, 50) // 50ms 防抖
}, { immediate: true })

watch(() => props.duration, (newDuration) => {
  if (newDuration === 0) {
    displayProgress.value = 0
  }
})

const togglePlay = () => {
  if (props.isPlaying) {
    emit('pause')
  } else {
    emit('play')
  }
}

// 拖动中（实时更新显示，但不跳转）
const handleSeekInput = (value) => {
  isDragging = true
  displayProgress.value = value
  // 不立即跳转，等用户释放滑块
}

// 释放滑块时跳转
const handleSeek = (value) => {
  isDragging = false
  displayProgress.value = value
  console.log(`[AudioPlayer] 用户拖动到: ${value.toFixed(2)}s`)
  emit('seek', value)
}

const formatTime = (seconds) => {
  if (!seconds || isNaN(seconds) || seconds < 0) {
    return '0:00'
  }
  const mins = Math.floor(seconds / 60)
  const secs = Math.floor(seconds % 60)
  return `${mins}:${secs.toString().padStart(2, '0')}`
}
</script>

<style scoped>
.audio-player {
  width: 100%;
  padding: 24px 0;
}

.audio-controls {
  display: flex;
  align-items: center;
  gap: 20px;
  margin: 20px;
}

.play-button {
  flex-shrink: 0;
  /* width: 56px;
  height: 56px; */
  font-size: 24px;
  box-shadow: 0 4px 12px rgba(64, 158, 255, 0.3);
  transition: all 0.3s ease;
}

.play-button:hover {
  transform: scale(1.05);
  box-shadow: 0 6px 16px rgba(64, 158, 255, 0.4);
}

.play-button:active {
  transform: scale(0.95);
}

.progress-container {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-width: 0;
}

.progress-slider {
  width: 100%;
}

.progress-slider :deep(.el-slider__runway) {
  height: 8px;
  background: linear-gradient(90deg, #f0f2f5 0%, #e4e7ed 100%);
  border-radius: 4px;
  box-shadow: inset 0 1px 2px rgba(0, 0, 0, 0.05);
}

.progress-slider :deep(.el-slider__bar) {
  height: 8px;
  background: linear-gradient(90deg, #409eff 0%, #66b1ff 50%, #85c1ff 100%);
  border-radius: 4px;
  box-shadow: 0 2px 4px rgba(64, 158, 255, 0.3);
  transition: width 0.1s ease;
}

.progress-slider :deep(.el-slider__button) {
  width: 18px;
  height: 18px;
  border: 3px solid #409eff;
  background: linear-gradient(135deg, #ffffff 0%, #f5f7fa 100%);
  box-shadow: 0 2px 8px rgba(64, 158, 255, 0.4), 0 0 0 4px rgba(64, 158, 255, 0.1);
  transition: all 0.2s ease;
}

.progress-slider :deep(.el-slider__button:hover) {
  transform: scale(1.15);
  box-shadow: 0 4px 12px rgba(64, 158, 255, 0.5), 0 0 0 6px rgba(64, 158, 255, 0.15);
}

.progress-slider :deep(.el-slider__button-wrapper) {
  top: -12px;
}

.time-display {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  gap: 6px;
  font-size: 14px;
  font-variant-numeric: tabular-nums;
  letter-spacing: 0.5px;
}

.current-time {
  color: #409eff;
  font-weight: 600;
  min-width: 45px;
  text-align: right;
}

.separator {
  color: #c0c4cc;
  font-weight: 300;
}

.total-time {
  color: #909399;
  font-weight: 500;
  min-width: 45px;
  text-align: left;
}

.status-text {
  font-size: 12px;
  font-weight: 500;
}

.loading-icon {
  animation: rotate 1s linear infinite;
  color: #409eff;
}

@keyframes rotate {
  from {
    transform: rotate(0deg);
  }
  to {
    transform: rotate(360deg);
  }
}
</style>

