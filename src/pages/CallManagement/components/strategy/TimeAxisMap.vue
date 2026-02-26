<template>
  <div class="time-axis-map" v-if="timeRange && nodes.length > 0">
    <!-- <div class="time-axis-header">
      <div class="time-label">时间轴</div>
      <div class="time-range">
        {{ formatTime(timeRange.min) }} - {{ formatTime(timeRange.max) }}
      </div>
    </div> -->
    <div class="time-axis-container" ref="timeAxisContainer">
      <div class="time-axis-scale">
        <!-- 时间刻度线 -->
        <div 
          v-for="(tick, index) in timeTicks" 
          :key="`tick-${tick.time}-${index}`"
          class="time-tick"
          :style="{ 
            left: `${tick.position}%`,
            transform: 'translateX(-50%)',
            pointerEvents: 'none' // 防止刻度标签阻挡点击
          }"
        >
          <div class="tick-line"></div>
          <div class="tick-label">{{ tick.label }}</div>
        </div>
      </div>
      
      <!-- 节点时间范围条 -->
      <div class="node-time-bars" v-if="hasValidTimeData">
        <!-- 单个节点选中的背景高亮 -->
        <div 
          v-if="selectedNodeId && !timeAxisSelectedNodeIds.length"
          class="time-axis-background-highlight"
          :style="getSelectedNodeBackgroundStyle()"
        ></div>
        <!-- 时间轴选中多个节点的背景高亮 -->
        <div 
          v-for="nodeId in timeAxisSelectedNodeIds"
          :key="`highlight-${nodeId}`"
          class="time-axis-background-highlight time-axis-multi-selected"
          :style="getNodeBackgroundStyle(nodeId)"
        ></div>
        <div 
          v-for="node in sortedNodes" 
          :key="node.id"
          class="node-time-bar"
          :class="{ 
            'node-time-bar-active': selectedNodeId === node.id && !timeAxisSelectedNodeIds.length,
            'node-time-bar-time-axis-selected': timeAxisSelectedNodeIds.includes(node.id)
          }"
          :style="getNodeTimeBarStyle(node)"
          :title="getNodeTimeTooltip(node)"
          @click="handleNodeBarClick(node)"
        >
          <!-- 不显示文字，只显示时间条 -->
        </div>
      </div>
      <!-- 没有时间数据时的提示 -->
      <div v-else class="no-time-data-tip">
        <span>请先设置触达时间</span>
      </div>
    </div>
  </div>
</template>

<script>
export default {
  name: 'TimeAxisMap',
  props: {
    nodes: {
      type: Array,
      default: () => []
    },
    selectedNodeId: {
      type: Number,
      default: null
    },
    timeAxisSelectedNodeIds: {
      type: Array,
      default: () => []
    }
  },
  emits: ['node-click'],
  computed: {
    // 计算所有节点的时间范围（包括所有节点，即使没有时间数据）
    timeRange() {
      if (!this.nodes || this.nodes.length === 0) {
        return null;
      }
      
      const times = [];
      let hasTimeData = false;
      
      this.nodes.forEach(node => {
        const nodeData = node.data || {};
        if (nodeData.timeType === 'fixed' && nodeData.startTime && nodeData.endTime) {
          // 固定时间类型，必须有开始时间和结束时间
          const start = this.timeToMinutes(nodeData.startTime);
          const end = this.timeToMinutes(nodeData.endTime);
          if (start > 0 || end > 0) {
            times.push(start, end);
            hasTimeData = true;
          }
        } else if (nodeData.timeType === 'interval_f') {
          // 间隔时间类型：显示有效时段（invalidStartTime和invalidEndTime）
          const invalidStartTime = nodeData.invalidStartTime;
          const invalidEndTime = nodeData.invalidEndTime;
          
          if (invalidStartTime && invalidEndTime) {
            const start = this.timeToMinutes(invalidStartTime);
            const end = this.timeToMinutes(invalidEndTime);
            if (start >= 0 && end > start) {
              times.push(start, end);
              hasTimeData = true;
            }
          } else if (invalidStartTime || invalidEndTime) {
            // 如果只有一个有效时段时间，也显示时间轴
            if (invalidStartTime) {
              const start = this.timeToMinutes(invalidStartTime);
              times.push(start);
              hasTimeData = true;
            }
            if (invalidEndTime) {
              const end = this.timeToMinutes(invalidEndTime);
              times.push(end);
              hasTimeData = true;
            }
          }
        }
      });
      
      // 如果没有时间数据，返回null，不显示时间轴
      if (!hasTimeData || times.length === 0) {
        return null;
      }
      
      const min = Math.min(...times);
      const max = Math.max(...times);
      
      // 向上取整到下一个整点（60分钟）
      const roundedMax = Math.ceil(max / 60) * 60;
      // 向下取整到上一个整点
      const roundedMin = Math.floor(min / 60) * 60;
      
      // 计算最终范围，确保最小值为0，最大值为1440（24小时）
      const finalMin = Math.max(0, roundedMin);
      const finalMax = Math.min(1440, roundedMax);
      
      return {
        min: finalMin,
        max: finalMax,
        // 保存原始范围，用于精确计算位置
        originalMin: min,
        originalMax: max
      };
    },
    
    // 生成时间刻度
    timeTicks() {
      if (!this.timeRange) {
        return [];
      }
      
      const ticks = [];
      const range = this.timeRange.max - this.timeRange.min;
      
      if (range <= 0) {
        return [];
      }
      
      // 根据时间范围决定刻度间隔，确保刻度对齐到整点
      let tickInterval; // 分钟数
      if (range <= 120) {
        // 2小时以内，每10分钟一个刻度
        tickInterval = 10;
      } else if (range <= 360) {
        // 6小时以内，每30分钟一个刻度
        tickInterval = 30;
      } else {
        // 超过6小时，每小时一个刻度（整点）
        tickInterval = 60;
      }
      
      // 计算起始时间（向下取整到最近的刻度）
      const startTick = Math.floor(this.timeRange.min / tickInterval) * tickInterval;
      // 结束时间向上取整到下一个刻度，确保包含最大时间
      const endTick = Math.ceil(this.timeRange.max / tickInterval) * tickInterval;
      
      // 生成刻度，确保位置计算精确
      for (let time = startTick; time <= endTick; time += tickInterval) {
        // 使用与时间条相同的位置计算公式
        const position = ((time - this.timeRange.min) / range) * 100;
        // 只显示在可见范围内的刻度（允许稍微超出以显示边界刻度）
        if (position >= -5 && position <= 105) {
          ticks.push({
            time,
            position: Math.max(0, Math.min(100, position)), // 限制在0-100%范围内
            label: this.minutesToTimeString(time)
          });
        }
      }
      
      return ticks;
    },
    
    // 按时间排序的节点（只包含有有效时间数据的节点）
    sortedNodes() {
      return [...this.nodes].filter(node => {
        const nodeData = node.data || {};
        // 固定时间类型：必须有开始时间和结束时间
        if (nodeData.timeType === 'fixed') {
          return nodeData.startTime && nodeData.endTime;
        }
        // 间隔时间类型：必须有有效时段
        if (nodeData.timeType === 'interval_f') {
          return nodeData.invalidStartTime && nodeData.invalidEndTime;
        }
        // 其他情况：必须有开始时间和结束时间
        return nodeData.startTime && nodeData.endTime;
      }).sort((a, b) => {
        const aTime = this.getNodeStartTime(a);
        const bTime = this.getNodeStartTime(b);
        return aTime - bTime;
      });
    },
    
    // 检查是否有有效的时间数据
    hasValidTimeData() {
      if (!this.timeRange) {
        return false;
      }
      return this.sortedNodes.length > 0;
    }
  },
  methods: {
    // 将时间字符串转换为分钟数（支持 HH:mm 和 HH:mm:ss 格式）
    timeToMinutes(timeStr) {
      if (!timeStr) return 0;
      
      // 处理字符串格式的时间
      if (typeof timeStr === 'string') {
        const parts = timeStr.split(':');
        if (parts.length >= 2) {
          const hours = parseInt(parts[0]) || 0;
          const minutes = parseInt(parts[1]) || 0;
          return hours * 60 + minutes;
        }
      }
      
      // 如果已经是数字，直接返回
      if (typeof timeStr === 'number') {
        return timeStr;
      }
      
      return 0;
    },
    
    // 将分钟数转换为时间字符串
    minutesToTimeString(minutes) {
      const hours = Math.floor(minutes / 60);
      const mins = Math.floor(minutes % 60);
      return `${String(hours).padStart(2, '0')}:${String(mins).padStart(2, '0')}`;
    },
    
    // 格式化时间显示
    formatTime(time) {
      return this.minutesToTimeString(time);
    },
    
    // 获取节点的开始时间（分钟数）
    getNodeStartTime(node) {
      const nodeData = node.data || {};
      // 固定时间类型：使用开始时间
      if (nodeData.timeType === 'fixed' && nodeData.startTime) {
        return this.timeToMinutes(nodeData.startTime);
      } else if (nodeData.timeType === 'interval_f' && nodeData.invalidStartTime) {
        // 间隔时间类型：使用有效时段的开始时间
        return this.timeToMinutes(nodeData.invalidStartTime);
      }
      return 0;
    },
    
    // 获取节点的结束时间（分钟数）
    getNodeEndTime(node) {
      const nodeData = node.data || {};
      if (nodeData.timeType === 'fixed' && nodeData.endTime) {
        return this.timeToMinutes(nodeData.endTime);
      } else if (nodeData.timeType === 'interval_f' && nodeData.invalidEndTime) {
        // 间隔时间类型：使用有效时段的结束时间
        return this.timeToMinutes(nodeData.invalidEndTime);
      }
      return 0;
    },
    
    // 获取节点时间条的样式（只显示有有效时间数据的节点）
    getNodeTimeBarStyle(node) {
      if (!this.timeRange) {
        return { display: 'none' }; // 没有时间范围时不显示
      }
      
      const nodeData = node.data || {};
      let startTime = this.getNodeStartTime(node);
      let endTime = this.getNodeEndTime(node);
      
      // 间隔时间类型：显示有效时段的时间范围条
      if (nodeData.timeType === 'interval_f') {
        // 必须有有效时段才显示
        if (!nodeData.invalidStartTime || !nodeData.invalidEndTime) {
          return { display: 'none' };
        }
        // 使用有效时段作为时间范围
        const invalidStart = this.timeToMinutes(nodeData.invalidStartTime);
        const invalidEnd = this.timeToMinutes(nodeData.invalidEndTime);
        if (invalidStart >= 0 && invalidEnd > invalidStart) {
          startTime = invalidStart;
          endTime = invalidEnd;
        } else {
          return { display: 'none' };
        }
      } else if (nodeData.timeType === 'fixed') {
        // 固定时间类型：必须有开始时间和结束时间才显示
        if (!nodeData.startTime || !nodeData.endTime) {
          return { display: 'none' }; // 没有完整时间数据时不显示
        }
      } else {
        // 没有设置时间类型或时间数据不完整，不显示
        if (!startTime || !endTime) {
          return { display: 'none' };
        }
      }
      
      const range = this.timeRange.max - this.timeRange.min;
      
      if (range <= 0) {
        return { display: 'none' };
      }
      
      // 计算时间条的位置，确保与刻度对齐
      // 刻度使用 translateX(-50%) 居中，所以时间条的位置应该精确对应时间值
      // 使用精确的浮点数计算，避免精度丢失
      // 注意：刻度位置和时间条位置使用相同的计算公式，确保对齐
      const leftPercent = range > 0 ? ((startTime - this.timeRange.min) / range) * 100 : 0;
      const widthPercent = range > 0 ? ((endTime - startTime) / range) * 100 : 0;
      
      // 确保最小宽度，但不要限制位置
      const finalWidth = Math.max(0.5, widthPercent); // 最小宽度0.5%
      
      // 直接使用计算的位置，不进行边界限制，确保精确对齐
      // 刻度位置计算公式：((time - this.timeRange.min) / range) * 100
      // 时间条位置计算公式：((startTime - this.timeRange.min) / range) * 100
      // 两者使用相同的基准，应该完全对齐
      return {
        left: `${leftPercent}%`,
        width: `${finalWidth}%`,
        minWidth: '30px', // 最小宽度30px
        top: '0px' // 确保时间条在刻度下方
      };
    },
    
    // 获取节点标签（显示id，没有id显示"新加"）
    getNodeLabel(node) {
      const nodeData = node.data || {};
      // 优先使用roundId，如果没有则使用id，都没有则显示"新加"
      if (nodeData.roundId) {
        return `ID: ${nodeData.roundId}`;
      } else if (node.id) {
        return `ID: ${node.id}`;
      } else {
        return '新加';
      }
    },
    
    // 处理节点时间条点击事件
    handleNodeBarClick(node) {
      if (!node) {
        return;
      }
      // 触发事件，让父组件处理定位逻辑
      this.$emit('node-click', node);
    },
    
    // 获取节点时间提示
    getNodeTimeTooltip(node) {
      const nodeData = node.data || {};
      let timeInfo = '';
      
      if (nodeData.timeType === 'fixed' && nodeData.startTime && nodeData.endTime) {
        timeInfo = `${nodeData.startTime} - ${nodeData.endTime}`;
      } else if (nodeData.timeType === 'interval_f' && nodeData.startTime) {
        timeInfo = `间隔时间: ${nodeData.startTime}分钟`;
      } else {
        timeInfo = '未设置时间';
      }
      
      const lunaLabel = nodeData.lunaLabel && Array.isArray(nodeData.lunaLabel) 
        ? nodeData.lunaLabel.join(',') 
        : (nodeData.lunaLabel || 'ALL');
      
      const nodeId = nodeData.roundId || node.id || '新加';
      
      return `ID: ${nodeId} (${lunaLabel}): ${timeInfo}`;
    },
    
    // 获取选中节点的背景高亮样式（单个节点选中时）
    getSelectedNodeBackgroundStyle() {
      if (!this.timeRange || !this.selectedNodeId) {
        return { display: 'none' };
      }
      
      // 先从所有节点中查找，确保能找到选中的节点
      const selectedNode = this.nodes.find(n => n.id === this.selectedNodeId);
      if (!selectedNode) {
        return { display: 'none' };
      }
      
      // 检查节点是否有有效的时间数据
      const nodeData = selectedNode.data || {};
      if (nodeData.timeType === 'fixed' && (!nodeData.startTime || !nodeData.endTime)) {
        return { display: 'none' };
      }
      if (nodeData.timeType === 'interval_f' && (!nodeData.invalidStartTime || !nodeData.invalidEndTime)) {
        return { display: 'none' };
      }
      
      return this.getNodeBackgroundStyleByNode(selectedNode);
    },
    
    // 根据节点ID获取背景高亮样式
    getNodeBackgroundStyle(nodeId) {
      if (!this.timeRange) {
        return { display: 'none' };
      }
      
      const node = this.sortedNodes.find(n => n.id === nodeId);
      if (!node) {
        return { display: 'none' };
      }
      
      return this.getNodeBackgroundStyleByNode(node);
    },
    
    // 根据节点对象获取背景高亮样式
    getNodeBackgroundStyleByNode(node) {
      if (!this.timeRange) {
        return { display: 'none' };
      }
      
      const nodeData = node.data || {};
      let startTime = this.getNodeStartTime(node);
      let endTime = this.getNodeEndTime(node);
      
      // 间隔时间类型：显示有效时段
      if (nodeData.timeType === 'interval_f') {
        if (!nodeData.invalidStartTime || !nodeData.invalidEndTime) {
          return { display: 'none' };
        }
        const invalidStart = this.timeToMinutes(nodeData.invalidStartTime);
        const invalidEnd = this.timeToMinutes(nodeData.invalidEndTime);
        if (invalidStart >= 0 && invalidEnd > invalidStart) {
          startTime = invalidStart;
          endTime = invalidEnd;
        } else {
          return { display: 'none' };
        }
      } else if (nodeData.timeType === 'fixed') {
        if (!nodeData.startTime || !nodeData.endTime) {
          return { display: 'none' };
        }
      } else {
        if (!startTime || !endTime) {
          return { display: 'none' };
        }
      }
      
      const range = this.timeRange.max - this.timeRange.min;
      if (range <= 0) {
        return { display: 'none' };
      }
      
      const leftPercent = range > 0 ? ((startTime - this.timeRange.min) / range) * 100 : 0;
      const widthPercent = range > 0 ? ((endTime - startTime) / range) * 100 : 0;
      
      return {
        left: `${leftPercent}%`,
        width: `${Math.max(0.5, widthPercent)}%`,
        height: '100%',
        position: 'absolute',
        top: '0',
        zIndex: 0
      };
    }
  }
};
</script>

<style lang="scss" scoped>
.time-axis-map {
  width: 100%;
  background: #fff;
  border: 1px solid #e4e7ed;
  border-radius: 4px;
  margin-bottom: 10px;
  padding: 12px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.05);
}

.time-axis-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
  padding-bottom: 8px;
  border-bottom: 1px solid #e4e7ed;
  
  .time-label {
    font-weight: 600;
    color: #333;
    font-size: 14px;
  }
  
  .time-range {
    color: #666;
    font-size: 12px;
  }
}

.time-axis-container {
  position: relative;
  height: 80px;
  width: 100%;
  overflow-x: auto; // 允许横向滚动
  overflow-y: visible; // 允许时间条溢出显示
  padding-left: 25px; // 左边留出空间，防止刻度被遮挡
  padding-right: 25px; // 右边留出空间
}

.time-axis-scale {
  position: relative;
  height: 40px;
  border-bottom: 2px solid #07816a;
  box-sizing: border-box;
  z-index: 2; // 确保刻度在时间条之上
  background: #fff; // 添加白色背景，确保刻度清晰可见
  padding-bottom: 4px; // 底部留出更多空间
  margin-bottom: 2px; // 底部外边距
  
  .time-tick {
    position: absolute;
    top: 0;
    display: flex;
    flex-direction: column;
    align-items: center;
    box-sizing: border-box;
    z-index: 3; // 确保刻度标签在最上层
    pointer-events: none; // 防止刻度标签阻挡点击
    
    .tick-line {
      width: 2px;
      height: 10px;
      background: #07816a;
      margin-bottom: 12px;
      box-sizing: border-box;
      flex-shrink: 0;
      box-shadow: 0 0 2px rgba(7, 129, 106, 0.3); // 添加阴影，让刻度线更明显
    }
    
    .tick-label {
      font-size: 11px;
      color: #07816a;
      font-weight: 600;
      white-space: nowrap;
      text-align: center;
      line-height: 1.2;
      box-sizing: border-box;
      user-select: none;
      background: #fff; // 添加白色背景，防止被时间条遮挡
      padding: 3px 6px;
      border-radius: 3px;
      border: 1px solid rgba(7, 129, 106, 0.3); // 添加边框，让标签更明显
      min-width: 45px; // 确保标签有足够宽度
      box-shadow: 0 1px 3px rgba(0, 0, 0, 0.15); // 添加阴影，让标签更突出
      position: relative;
      z-index: 4; // 确保标签在最上层
    }
  }
}

.node-time-bars {
  position: relative;
  height: 24px;
  margin-top: 14px; // 进一步增加间距，确保不遮挡刻度
  min-width: 100%; // 确保至少占满容器宽度
  overflow: visible; // 允许时间条溢出显示
  box-sizing: border-box;
  z-index: 1; // 确保时间条在刻度下方
}

.time-axis-background-highlight {
  position: absolute;
  background: rgba(7, 129, 106, 0.15); // 时间轴颜色的浅色背景
  border-radius: 2px;
  pointer-events: none; // 不阻挡点击事件
  z-index: 0; // 在时间条下方
  
  &.time-axis-multi-selected {
    background: rgba(7, 129, 106, 0.2); // 多个节点选中时稍微深一点
  }
}

.node-time-bar {
  position: absolute;
  height: 20px;
  background: rgba(7, 129, 106, 0.3); // 浅色主题色（未高亮）
  border-radius: 3px;
  display: flex;
  align-items: center;
  padding: 0;
  margin: 0;
  cursor: pointer;
  transition: all 0.3s ease;
  box-shadow: 0 2px 4px rgba(7, 129, 106, 0.2);
  box-sizing: border-box;
  min-width: 30px; // 最小宽度30px
  overflow: visible; // 允许时间条溢出显示
  
  &:hover {
    transform: translateY(-2px);
    box-shadow: 0 4px 8px rgba(7, 129, 106, 0.3);
    z-index: 10;
  }
  
  &.node-time-bar-active {
    background: #07816a; // 主题色（高亮）
    box-shadow: 0 4px 8px rgba(7, 129, 106, 0.4);
    z-index: 10;
  }
  
  &.node-time-bar-time-axis-selected {
    background: #07816a; // 时间轴选中颜色（绿色）
    box-shadow: 0 4px 8px rgba(7, 129, 106, 0.4);
    z-index: 10;
    border: 2px solid #07816a; // 添加边框以区分
  }
  
  .node-time-label {
    font-size: 11px;
    color: #fff;
    font-weight: 500;
    white-space: nowrap;
    overflow: visible; // 允许文字溢出
    text-overflow: ellipsis;
    flex-shrink: 0; // 防止文字被压缩
  }
}

.no-time-data-tip {
  display: flex;
  align-items: center;
  justify-content: center;
  height: 60px;
  color: #999;
  font-size: 14px;
  text-align: center;
  padding: 20px;
  border: 1px dashed #e4e7ed;
  border-radius: 4px;
  background: #fafafa;
  margin-top: 14px;
}
</style>
