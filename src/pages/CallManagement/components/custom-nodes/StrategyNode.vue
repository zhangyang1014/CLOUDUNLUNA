<template>
  <div class="strategy-node" @click="handleClick">
    <!-- VueFlow Handle连接点 -->
    <Handle type="target" position="top" id="top" />
    <Handle type="source" position="bottom" id="bottom" />
    
    <!-- 节点边框 -->
    <div
      class="node-bg"
      :class="{
        active: isSelected,
        dragging: isDragging,
        'node-error': hasError
      }"
      :style="{
        borderColor: borderColor,
        backgroundColor: isSelected ? '#e6f7ff' : '#fff'
      }"
    >
      <!-- 节点详情 -->
      <div
        v-for="(detail, index) in nodeDetails"
        :key="index"
        class="node-detail"
        :title="detail.fullValue || `${detail.key}: ${detail.value}`"
        @mouseenter="showTooltip($event, detail)"
        @mouseleave="hideTooltip"
      >
        {{ getTruncatedText(detail) }}
      </div>
      
      <!-- 操作按钮 -->
      <div class="node-actions" v-if="!isView">
        <!-- 复制按钮 -->
        <el-button
          v-if="index !== 1"
          type="text"
          size="small"
          circle
          @click.stop="copyNode"
          class="action-btn"
        >
          📋
        </el-button>
        <!-- 删除按钮 -->
        <el-button
          v-if="index !== 1"
          type="text"
          size="small"
          circle
          @click.stop="deleteNode"
          class="action-btn"
        >
          🗑️
        </el-button>
        <!-- 连接按钮 -->
        <el-button
          type="text"
          size="small"
          circle
          @click.stop="startConnection"
          class="action-btn connect-btn"
        >
          🔗
        </el-button>
      </div>
      
      <!-- 添加子节点按钮 -->
      <el-button
        v-if="!isView"
        type="primary"
        size="small"
        :disabled="!canAddNewRound"
        @click.stop="addChildNode"
        class="add-btn"
        circle
      >
          +
        </el-button>
      </div>
    </div>
</template>

<script>
import { Handle } from '@vue-flow/core'

export default {
  name: 'StrategyNode',
  components: { Handle },
  props: {
    data: Object,
    selected: Boolean,
    dragging: Boolean,
    hasError: Boolean,
    index: Number,
    isView: Boolean,
    canAddNewRound: Boolean,
    nodeDetails: Array
  },
  computed: {
    isSelected() {
      return this.selected;
    },
    isDragging() {
      return this.dragging;
    },
    borderColor() {
      if (this.hasError) return '#ff4d4f';
      if (this.isSelected) return '#1890ff';
      return '#d9d9d9';
    }
  },
  methods: {
    getTruncatedText(detail) {
      const fullText = `${detail.key}: ${detail.value}`;
      const maxChars = 35;
      if (fullText.length <= maxChars) {
        return fullText;
      }
      return fullText.substring(0, maxChars - 3) + '...';
    },
    handleClick() {
      this.$emit('node-click', this.data);
    },
    showTooltip(event, detail) {
      const fullText = `${detail.key}: ${detail.fullValue || detail.value}`;
      const displayedText = this.getTruncatedText(detail);
      if (fullText === displayedText) {
        return;
      }
      // 触发tooltip显示
      this.$parent.$emit('show-tooltip', { event, content: fullText });
    },
    hideTooltip() {
      this.$parent.$emit('hide-tooltip');
    },
    copyNode() {
      this.$emit('copy-node', this.data);
    },
    deleteNode() {
      this.$emit('delete-node', this.data);
    },
    startConnection() {
      this.$emit('start-connection', this.data);
    },
    addChildNode() {
      this.$emit('add-child-node', this.data);
    }
  }
};
</script>

<style scoped lang="scss">
.strategy-node {
  width: 100%;
  height: 100%;
  position: relative;
  cursor: pointer;
  
  .node-bg {
    min-width: 280px;
    min-height: 120px;
    padding: 10px;
    border-radius: 8px;
    border: 2px solid #d9d9d9;
    background: #fff;
    transition: all 0.3s;
    
    &.active {
      box-shadow: 0 0 0 3px rgba(24, 144, 255, 0.2);
    }
    
    &.dragging {
      opacity: 0.8;
    }
    
    &.node-error {
      animation: shake 0.5s;
    }
  }
  
  .node-detail {
    font-size: 12px;
    line-height: 20px;
    color: #333;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
    margin-bottom: 5px;
  }
  
  .node-actions {
    position: absolute;
    top: 5px;
    right: 5px;
    display: flex;
    flex-direction: column;
    gap: 5px;
    
    .action-btn {
      width: 20px;
      height: 20px;
      padding: 0;
      font-size: 14px;
      
      &.connect-btn {
        color: #1890ff;
      }
    }
  }
  
  .add-btn {
    position: absolute;
    bottom: -15px;
    left: 50%;
    transform: translateX(-50%);
    width: 24px;
    height: 24px;
    
    &.disabled {
      background: #d9d9d9;
    }
  }
}

@keyframes shake {
  0%, 100% { transform: translateX(0); }
  25% { transform: translateX(-10px); }
  75% { transform: translateX(10px); }
}
</style>
