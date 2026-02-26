# VueFlow 实现流线型流程图

## 🎯 可以实现的特性

### ✅ 1. 流线型连接线（多种样式）

```vue
<template>
  <VueFlow v-model="nodes" v-model:edges="edges">
    <!-- 默认实线 -->
    <Edge 
      id="e1" 
      source="start" 
      target="waypoint1"
      :style="{ stroke: '#gray' }"
    />
    
    <!-- 虚线（动画） -->
    <Edge 
      id="e2" 
      source="start" 
      target="waypoint2"
      :style="{ stroke: '#gray', strokeDasharray: '5,5' }"
    />
    
    <!-- 平滑曲线 -->
    <Edge 
      id="e3" 
      source="waypoint1" 
      target="end"
      type="default"
      :style="{ stroke: '#1890ff' }"
    />
    
    <!-- 贝塞尔曲线 -->
    <Edge 
      id="e4" 
      source="waypoint2" 
      target="end"
      type="bezier"
      :style="{ stroke: '#52c41a' }"
      animated
    />
  </VueFlow>
</template>

<script>
export default {
  data() {
    return {
      nodes: [
        {
          id: 'start',
          label: 'START',
          position: { x: 400, y: 0 },
          type: 'default',
          style: { 
            border: '2px solid #1890ff',
            background: '#fff',
            borderRadius: '8px'
          }
        },
        {
          id: 'waypoint1',
          label: 'WAYPOINT',
          position: { x: 200, y: 150 },
          type: 'default'
        },
        {
          id: 'waypoint2',
          label: 'WAYPOINT',
          position: { x: 600, y: 150 },
          type: 'default'
        },
        {
          id: 'end',
          label: 'END',
          position: { x: 400, y: 300 },
          type: 'default',
          style: { 
            border: '2px solid #ff4d4f',
            background: '#fff',
            borderRadius: '8px'
          }
        }
      ],
      edges: [
        {
          id: 'e1',
          source: 'start',
          target: 'waypoint1',
          type: 'default',
          style: { stroke: '#gray' }
        },
        {
          id: 'e2',
          source: 'start',
          target: 'waypoint2',
          type: 'default',
          style: { stroke: '#gray', strokeDasharray: '5,5' }
        },
        {
          id: 'e3',
          source: 'waypoint1',
          target: 'end',
          type: 'default',
          style: { stroke: '#1890ff' }
        },
        {
          id: 'e4',
          source: 'waypoint2',
          target: 'end',
          type: 'bezier',
          animated: true,
          style: { stroke: '#52c41a' }
        }
      ]
    }
  }
}
</script>
```

### ✅ 2. 完整的控制面板

```vue
<template>
  <div class="flow-container">
    <VueFlow 
      v-model="nodes" 
      v-model:edges="edges"
      :default-viewport="{ zoom: 1, x: 0, y: 0 }"
      :min-zoom="0.2"
      :max-zoom="4"
    >
      <!-- 网格背景 -->
      <Background pattern-color="#aaa" :gap="16" :size="2" />
      
      <!-- 迷你地图 -->
      <Minimap 
        :node-stroke-color="#0041d0"
        :node-color="#fff"
        :node-border-radius="2"
      />
      
      <!-- 控制面板 -->
      <Controls 
        :show-zoom="true"
        :show-fitview="true"
        :show-interactive="true"
      />
      
      <!-- 节点和连接线 -->
      <Node v-for="node in nodes" :key="node.id" />
      <Edge v-for="edge in edges" :key="edge.id" />
    </VueFlow>
  </div>
</template>
```

### ✅ 3. 自定义节点样式

```vue
<!-- 自定义 START 节点 -->
<template>
  <div class="start-node">
    <div class="node-label">{{ data.label }}</div>
    <div class="node-icon">
      <el-icon><CaretRight /></el-icon>
    </div>
  </div>
</template>

<script>
export default {
  name: 'StartNode',
  props: ['data']
}
</script>

<style scoped>
.start-node {
  width: 120px;
  height: 60px;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  border: 2px solid #1890ff;
  border-radius: 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  font-weight: bold;
  box-shadow: 0 2px 8px rgba(0,0,0,0.1);
}

.start-node:hover {
  box-shadow: 0 4px 12px rgba(0,0,0,0.2);
  transform: translateY(-2px);
  transition: all 0.3s;
}
</style>
```

### ✅ 4. 工具栏按钮功能

```vue
<template>
  <div class="flow-wrapper">
    <!-- 自定义工具栏 -->
    <div class="toolbar">
      <el-button-group>
        <el-button @click="zoomIn" :icon="ZoomIn">放大</el-button>
        <el-button @click="zoomOut" :icon="ZoomOut">缩小</el-button>
        <el-button @click="fitView" :icon="FullScreen">适应视图</el-button>
        <el-button @click="lockViewport" :icon="Lock">
          {{ isLocked ? '解锁' : '锁定' }}
        </el-button>
      </el-button-group>
      
      <!-- 连接线样式切换 -->
      <el-select v-model="edgeType" @change="updateEdgeType">
        <el-option label="直线" value="default" />
        <el-option label="平滑曲线" value="default" />
        <el-option label="贝塞尔曲线" value="bezier" />
      </el-select>
    </div>

    <VueFlow 
      v-model="nodes" 
      v-model:edges="edges"
      ref="vueFlowInstance"
    >
      <Background />
      <Controls />
    </VueFlow>
  </div>
</template>

<script>
import { ZoomIn, ZoomOut, FullScreen, Lock } from '@element-plus/icons-vue'

export default {
  components: { ZoomIn, ZoomOut, FullScreen, Lock },
  data() {
    return {
      edgeType: 'default',
      isLocked: false
    }
  },
  methods: {
    zoomIn() {
      this.$refs.vueFlowInstance.zoomIn()
    },
    zoomOut() {
      this.$refs.vueFlowInstance.zoomOut()
    },
    fitView() {
      this.$refs.vueFlowInstance.fitView()
    },
    lockViewport() {
      this.isLocked = !this.isLocked
      // 控制视图锁定
      if (this.isLocked) {
        // 禁止拖拽和缩放
      } else {
        // 允许拖拽和缩放
      }
    },
    updateEdgeType(type) {
      // 更新所有连接线类型
      this.edges = this.edges.map(edge => ({
        ...edge,
        type
      }))
    }
  }
}
</script>
```

### ✅ 5. 动画效果

```vue
<template>
  <VueFlow v-model="nodes" v-model:edges="edges">
    <!-- 带动画的连接线 -->
    <Edge 
      source="start"
      target="end"
      animated
      :style="{ 
        stroke: '#1890ff',
        strokeWidth: 3
      }"
    >
      <!-- 可以添加节点到达动画 -->
      <AnimationMarkers />
    </Edge>
  </VueFlow>
</template>
```

### ✅ 6. 完整的配置示例

```javascript
export default {
  name: 'StrategyFlow',
  data() {
    return {
      nodes: [
        {
          id: 'start',
          label: 'START',
          position: { x: 400, y: 50 },
          type: 'startNode',
          style: {
            width: 140,
            height: 60,
            border: '2px solid #1890ff',
            borderRadius: '8px'
          }
        },
        // ... 更多节点
      ],
      edges: [
        {
          id: 'e1',
          source: 'start',
          target: 'waypoint1',
          type: 'default',
          animated: false,
          style: { stroke: '#888' }
        },
        // ... 更多连接线
      ]
    }
  },
  
  // VueFlow 配置
  methods: {
    // 节点点击事件
    onNodeClick(event) {
      console.log('节点点击:', event.node)
      this.selectedNodeId = event.node.id
    },
    
    // 连接完成事件
    onConnect(event) {
      console.log('连接完成:', event)
    },
    
    // 连接验证
    isValidConnection(edge) {
      // 自定义验证逻辑
      return edge.source !== edge.target
    }
  }
}
```

### ✅ 7. 样式定制

```scss
<style scoped>
// 容器样式
:deep(.vue-flow) {
  background: linear-gradient(to right, #f8f9fa 1px, transparent 1px),
              linear-gradient(to bottom, #f8f9fa 1px, transparent 1px);
  background-size: 20px 20px;
}

// 节点选中效果
:deep(.vue-flow__node.selected) {
  outline: 3px solid #1890ff;
  box-shadow: 0 0 0 3px rgba(24, 144, 255, 0.2);
}

// 连接线悬停效果
:deep(.vue-flow__edge:hover) {
  stroke-width: 3;
  cursor: pointer;
}

// 控制面板样式
:deep(.vue-flow__controls) {
  background: white;
  border: 1px solid #ddd;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0,0,0,0.1);
}

// 迷你地图样式
:deep(.vue-flow__minimap) {
  border-radius: 8px;
  border: 2px solid #ddd;
}
</style>
```

## 📦 安装所需依赖

```bash
npm install @vueflow/core @vueflow/common @vueflow/background
```

## 🎨 完整功能列表

### ✅ 已内置支持
- ✅ 节点拖拽
- ✅ 放大/缩小
- ✅ 网格背景
- ✅ 迷你地图
- ✅ 适应视图
- ✅ 多种连接线样式（直线、曲线、贝塞尔）
- ✅ 动画连接线
- ✅ 虚线连接线
- ✅ 节点选择高亮
- ✅ 连线验证
- ✅ 快捷键支持

### ✅ 可以实现
- ✅ 节点自定义样式
- ✅ 连接线自定义样式
- ✅ 工具栏自定义
- ✅ 锁定/解锁视图
- ✅ 数据导入/导出
- ✅ 撤销/重做

## 🚀 快速开始

1. **安装**: `npm install @vueflow/core @vueflow/common`
2. **使用**: 参考上面的代码示例
3. **定制**: 根据业务需求修改节点和连接线样式

## 💡 与现有系统集成

```vue
<script>
export default {
  // 映射现有节点数据到 VueFlow 格式
  methods: {
    mapNodesToVueFlow() {
      return this.nodes.map(node => ({
        id: String(node.id),
        position: { x: node.x, y: node.y },
        data: { ...node.data },
        type: 'strategyNode',
        style: { width: node.width, height: node.height }
      }))
    },
    
    // 映射连接线
    mapEdgesToVueFlow() {
      return this.customConnections.map(conn => ({
        id: `e-${conn.fromNode.id}-${conn.toNode.id}`,
        source: String(conn.fromNode.id),
        target: String(conn.toNode.id),
        type: 'default',
        animated: false
      }))
    }
  }
}
</script>
```

## 🎯 结论

**完全可以实现图片中的所有效果！** 🎉

- ✅ 流线型连接线
- ✅ 虚线/实线样式
- ✅ 放大/缩小功能
- ✅ 锁定视图
- ✅ 适应视图
- ✅ 网格背景
- ✅ 平滑动画

只需要几行配置代码即可实现！✨

