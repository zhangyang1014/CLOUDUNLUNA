<template>
  <div
    class="strategy-node"
    :class="{
      'strategy-node--active': selected,
      'strategy-node--time-axis-selected': timeAxisSelected,
      'strategy-node--error': hasError
    }"
    @click="onNodeClick"
  >
    <!-- 节点内容 -->
    <div class="strategy-node__content">
      <!-- 节点详情列表 -->
      <div class="strategy-node__details">
        <div
          v-for="(detail, index) in nodeDetails"
          :key="index"
          class="strategy-node__detail-item"
          :title="detail.fullValue ? `${detail.key}: ${detail.fullValue}` : `${detail.key}: ${detail.value}`"
        >
          {{ getTruncatedText(detail) }}
        </div>
      </div>
    </div>

    <!-- 操作按钮 -->
    <div class="strategy-node__actions" v-if="!readonly">
      <!-- 复制按钮 -->
      <div
        v-if="data.index !== 1"
        class="strategy-node__action-btn"
        @click.stop="onCopy"
        title="复制节点"
      >
        📋
      </div>

      <!-- 删除按钮 -->
      <div
        v-if="data.index !== 1"
        class="strategy-node__action-btn"
        @click.stop="onDelete"
        title="删除节点"
      >
        🗑️
      </div>

      <!-- 连接按钮 -->
      <div
        class="strategy-node__action-btn strategy-node__action-btn--connect"
        @click.stop="onConnect"
        title="创建连接"
      >
        🔗
      </div>
    </div>

    <!-- 添加子节点按钮 -->
    <div
      v-if="!readonly"
      class="strategy-node__add-btn"
      :class="{ 'strategy-node__add-btn--disabled': !canAddChild }"
      @click.stop="onAddChild"
      title="添加子节点"
    >
      +
    </div>

    <!-- Vue Flow 的 Handle 组件 -->
    <Handle
      v-for="handle in handles"
      :key="handle.id"
      :id="handle.id"
      :type="handle.type"
      :position="handle.position"
      :style="handle.style"
    />
  </div>
</template>

<script setup>
import { computed } from 'vue';
import { Handle, Position } from '@vue-flow/core';

// Props 定义
const props = defineProps({
  // Vue Flow 自动注入的 props
  id: {
    type: String,
    required: true
  },
  data: {
    type: Object,
    default: () => ({})
  },
  selected: {
    type: Boolean,
    default: false
  },
  // 自定义 props
  readonly: {
    type: Boolean,
    default: false
  },
  canAddChild: {
    type: Boolean,
    default: true
  },
  timeAxisSelected: {
    type: Boolean,
    default: false
  }
});

// Emits 定义
const emit = defineEmits([
  'node-click',
  'node-copy',
  'node-delete',
  'node-connect',
  'node-add-child'
]);

// 计算属性
const nodeDetails = computed(() => props.data.details || []);
const hasError = computed(() => props.data.hasError || false);

// 定义连接点（handles）
const handles = computed(() => [
  {
    id: 'top',
    type: 'target',
    position: Position.Top,
    style: { opacity: 0 } // 隐藏但保持功能
  },
  {
    id: 'bottom',
    type: 'source',
    position: Position.Bottom,
    style: { opacity: 0 }
  },
  {
    id: 'left',
    type: 'target',
    position: Position.Left,
    style: { opacity: 0 }
  },
  {
    id: 'right',
    type: 'source',
    position: Position.Right,
    style: { opacity: 0 }
  }
]);

// 方法
const onNodeClick = () => {
  emit('node-click', { id: props.id, data: props.data });
};

const onCopy = () => {
  emit('node-copy', { id: props.id, data: props.data });
};

const onDelete = () => {
  emit('node-delete', { id: props.id, data: props.data });
};

const onConnect = () => {
  emit('node-connect', { id: props.id, data: props.data });
};

const onAddChild = () => {
  if (props.canAddChild) {
    emit('node-add-child', { id: props.id, data: props.data });
  }
};

const getTruncatedText = (detail) => {
  const fullText = `${detail.key}: ${detail.value}`;
  const maxChars = 35;
  
  if (fullText.length <= maxChars) {
    return fullText;
  }
  
  return fullText.substring(0, maxChars - 3) + '...';
};
</script>

<style lang="scss" scoped>
.strategy-node {
  min-width: 280px;
  min-height: 120px;
  background: #fff;
  border: 2px solid #d9d9d9;
  border-radius: 8px;
  padding: 12px;
  position: relative;
  cursor: pointer;
  transition: all 0.3s ease;

  &:hover {
    box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);

    .strategy-node__actions {
      opacity: 1;
    }
  }

  &--active {
    background: #e6f7ff;
    border-color: #1890ff;
    box-shadow: 0 0 0 3px rgba(24, 144, 255, 0.2);
  }

  &--time-axis-selected {
    background: rgba(7, 129, 106, 0.1); // 时间轴颜色（绿色）的浅色背景
    border-color: #07816a; // 时间轴颜色
    box-shadow: 0 0 0 3px rgba(7, 129, 106, 0.2); // 时间轴颜色的阴影
  }

  &--error {
    border-color: #ff4d4f !important;
    animation: error-pulse 1s ease-in-out infinite;
  }

  &__content {
    margin-bottom: 20px;
  }

  &__details {
    display: flex;
    flex-direction: column;
    gap: 8px;
  }

  &__detail-item {
    font-size: 12px;
    color: #666;
    line-height: 1.5;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &__actions {
    position: absolute;
    top: 8px;
    right: 8px;
    display: flex;
    flex-direction: column;
    gap: 6px;
    opacity: 0;
    transition: opacity 0.2s ease;
  }

  &__action-btn {
    width: 24px;
    height: 24px;
    display: flex;
    align-items: center;
    justify-content: center;
    background: #fff;
    border: 1px solid #ddd;
    border-radius: 50%;
    cursor: pointer;
    font-size: 12px;
    transition: all 0.2s ease;

    &:hover {
      background: #f0f0f0;
      transform: scale(1.1);
    }

    &--connect {
      border-color: #1890ff;
      
      &:hover {
        background: #e6f7ff;
      }
    }
  }

  &__add-btn {
    position: absolute;
    bottom: -18px;
    left: 50%;
    transform: translateX(-50%);
    width: 28px;
    height: 28px;
    display: flex;
    align-items: center;
    justify-content: center;
    background: #1890ff;
    color: #fff;
    border-radius: 50%;
    cursor: pointer;
    font-size: 18px;
    font-weight: bold;
    transition: all 0.2s ease;
    z-index: 10;

    &:hover {
      background: #40a9ff;
      transform: translateX(-50%) scale(1.1);
    }

    &--disabled {
      background: #d9d9d9;
      cursor: not-allowed;

      &:hover {
        background: #d9d9d9;
        transform: translateX(-50%);
      }
    }
  }
}

@keyframes error-pulse {
  0%, 100% {
    border-color: #ff4d4f;
    opacity: 1;
  }
  50% {
    border-color: #ff7875;
    opacity: 0.8;
  }
}
</style>

