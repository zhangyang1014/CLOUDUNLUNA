<template>
  <div class="flow-demo">
    <!-- 工具栏 -->
    <div class="toolbar">
      <el-button-group>
        <el-button @click="zoomIn" :icon="ZoomIn">放大</el-button>
        <el-button @click="zoomOut" :icon="ZoomOut">缩小</el-button>
        <el-button @click="fitView" :icon="FullScreen">适应视图</el-button>
        <el-button @click="lockViewport" :icon="isLocked ? Lock : Unlock">
          {{ isLocked ? '解锁' : '锁定' }}
        </el-button>
      </el-button-group>
      
      <el-select 
        v-model="edgeType" 
        @change="updateEdgeType"
        style="width: 150px; margin-left: 20px;"
      >
        <el-option label="直线" value="default" />
        <el-option label="平滑曲线" value="default" />
        <el-option label="贝塞尔曲线" value="bezier" />
      </el-select>
    </div>

    <!-- VueFlow 画布 -->
    <VueFlow 
      v-model="nodes" 
      v-model:edges="edges"
      :nodes-draggable="!isLocked"
      :nodes-connectable="!isLocked"
      :zoom-on-double-click="false"
      :pan-on-scroll="true"
      @connect="onConnect"
      @nodes-change="onNodesChange"
    >
      <!-- 网格背景 -->
      <Background pattern-color="#94a3b8" :gap="20" :size="1" />
      
      <!-- 控制面板（内置放大缩小等） -->
      <Controls 
        :show-zoom="true"
        :show-fitview="true"
        :show-interactive="true"
      />
      
      <!-- 迷你地图 -->
      <Minimap 
        :node-stroke-color="#1890ff"
        :node-color="#fff"
        :node-border-radius="2"
      />
      
      <!-- 自定义节点 -->
      <template #node-custom="{ data }">
        <div class="custom-node">
          <div class="node-label">{{ data.label }}</div>
          <div class="node-icon">
            <el-icon><Connection /></el-icon>
          </div>
        </div>
      </template>
    </VueFlow>
  </div>
</template>

<script>
import { VueFlow, useVueFlow, Background, Controls, Minimap } from '@vueflow/core'
import { ZoomIn, ZoomOut, FullScreen, Lock, Unlock, Connection } from '@element-plus/icons-vue'
import '@vueflow/core/dist/style.css'
import '@vueflow/core/dist/theme-default.css'

export default {
  name: 'FlowExample',
  components: {
    VueFlow,
    Background,
    Controls,
    Minimap,
    ZoomIn,
    ZoomOut,
    FullScreen,
    Lock,
    Unlock,
    Connection
  },
  setup() {
    const { fitView, zoomIn, zoomOut, getViewport, project } = useVueFlow()
    
    return {
      fitView,
      zoomIn,
      zoomOut
    }
  },
  data() {
    return {
      nodes: [
        {
          id: 'start',
          type: 'input',
          label: 'START',
          position: { x: 400, y: 0 },
          style: { 
            background: '#1890ff',
            color: '#fff',
            border: '2px solid #096dd9',
            borderRadius: '8px',
            fontWeight: 'bold'
          }
        },
        {
          id: 'waypoint1',
          label: 'WAYPOINT',
          position: { x: 200, y: 200 },
          style: { 
            background: '#fff',
            border: '2px solid #000',
            borderRadius: '8px',
            fontWeight: 'bold'
          }
        },
        {
          id: 'waypoint2',
          label: 'WAYPOINT',
          position: { x: 600, y: 200 },
          style: { 
            background: '#fff',
            border: '2px solid #000',
            borderRadius: '8px',
            fontWeight: 'bold'
          }
        },
        {
          id: 'end',
          type: 'output',
          label: 'END',
          position: { x: 400, y: 400 },
          style: { 
            background: '#ff4d4f',
            color: '#fff',
            border: '2px solid #cf1322',
            borderRadius: '8px',
            fontWeight: 'bold'
          }
        }
      ],
      edges: [
        {
          id: 'e1',
          source: 'start',
          target: 'waypoint1',
          type: 'default',
          style: { stroke: '#888' },
          label: 'ANIMATED EDGE',
          animated: true
        },
        {
          id: 'e2',
          source: 'start',
          target: 'waypoint2',
          type: 'default',
          style: { stroke: '#888' },
          label: 'DEFAULT EDGE'
        },
        {
          id: 'e3',
          source: 'waypoint1',
          target: 'end',
          type: 'default',
          style: { stroke: '#888' },
          animated: true
        },
        {
          id: 'e4',
          source: 'waypoint2',
          target: 'end',
          type: 'default',
          style: { stroke: '#888' },
          animated: true
        }
      ],
      edgeType: 'default',
      isLocked: false
    }
  },
  methods: {
    onConnect(event) {
      console.log('连接完成:', event)
    },
    
    onNodesChange(changes) {
      console.log('节点变化:', changes)
    },
    
    updateEdgeType(type) {
      // 更新所有连接线类型
      this.edges = this.edges.map(edge => ({
        ...edge,
        type
      }))
    },
    
    lockViewport() {
      this.isLocked = !this.isLocked
    }
  }
}
</script>

<style scoped>
.flow-demo {
  width: 100%;
  height: 600px;
  position: relative;
}

.toolbar {
  position: absolute;
  top: 20px;
  left: 20px;
  z-index: 10;
  display: flex;
  align-items: center;
  background: white;
  padding: 10px;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0,0,0,0.1);
}

/* 自定义节点样式 */
.custom-node {
  width: 100%;
  height: 100%;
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

.custom-node:hover {
  box-shadow: 0 4px 12px rgba(0,0,0,0.2);
  transform: translateY(-2px);
  transition: all 0.3s;
}

/* 流线型连接线样式 */
:deep(.vue-flow__edge) {
  transition: stroke-width 0.3s;
}

:deep(.vue-flow__edge:hover) {
  stroke-width: 3;
  cursor: pointer;
}

/* 动画连接线 */
:deep(.vue-flow__edge.animated) {
  stroke-dasharray: 10 5;
  animation: dashdraw 0.5s linear infinite;
}

@keyframes dashdraw {
  to {
    stroke-dashoffset: -15;
  }
}
</style>

