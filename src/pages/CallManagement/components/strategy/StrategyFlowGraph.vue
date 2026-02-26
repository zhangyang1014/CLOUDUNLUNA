<template>
  <div class="strategy-flow-graph">
    <!-- 工具栏 -->
    <div class="mindmap-toolbar">
      <div class="toolbar-left">
        <span class="toolbar-title">工作流编排</span>
        <span class="toolbar-tip">拖拽节点调整位置，点击节点编辑配置</span>
      </div>
      <div class="toolbar-right">
        <el-button 
          size="small" 
          @click="toggleTimeAxis"
          :icon="showTimeAxis ? 'View' : 'Hide'"
        >
          {{ showTimeAxis ? '隐藏' : '显示' }}时间轴
        </el-button>
        <el-button 
          size="small" 
          @click="toggleMiniMap"
          :icon="showMiniMap ? 'View' : 'Hide'"
        >
          {{ showMiniMap ? '隐藏' : '显示' }}缩略图
        </el-button>
      </div>
    </div>
    <!-- 时间轴组件 -->
    <TimeAxisMap 
      v-if="showTimeAxis"
      :nodes="nodes"
      :selected-node-id="selectedNodeId"
      :time-axis-selected-node-ids="timeAxisSelectedNodeIds"
      @node-click="handleTimeAxisNodeClick"
    />
    <div class="mindmap-container" ref="mindmapContainer">
      <!-- Vue Flow 画布 -->
      <VueFlow
        v-if="vueFlowReady"
        ref="vueFlowInstance"
        v-model:nodes="localVueFlowNodes"
        v-model:edges="localVueFlowEdges"
        :default-zoom="1"
        :min-zoom="0.5"
        :max-zoom="2"
        :fit-view-on-init="false"
        :snap-to-grid="true"
        :snap-grid="[15, 15]"
        class="vue-flow-container"
        @node-click="onVueFlowNodeClick"
        @node-drag-start="onVueFlowNodeDragStart"
        @node-drag-stop="onVueFlowNodeDragStop"
        @connect="onVueFlowConnect"
        @edges-delete="onVueFlowEdgeRemove"
        @edge-click="onVueFlowEdgeClick"
        @nodes-change="onVueFlowNodesChange"
      >
        <!-- 背景网格 -->
        <Background pattern-color="#aaa" :gap="16" />
        
        <!-- 控制按钮 -->
        <Controls 
          :show-zoom="true"
          :show-fitview="true"
          :show-interactive="false"
        />
        
        <!-- 小地图 - 可切换显示/隐藏，支持点击定位 -->
        <MiniMap 
          v-if="showMiniMap" 
          :pannable="true"
        />
        
        <!-- 自定义节点模板 -->
        <template #node-strategy="nodeProps">
          <StrategyNode
            v-bind="nodeProps"
            :readonly="readonly"
            :can-add-child="canAddNewRound"
            :time-axis-selected="timeAxisSelectedNodeIds.includes(Number(nodeProps.id))"
            @node-click="onVueFlowNodeClick"
            @node-copy="handleNodeCopy"
            @node-delete="handleNodeDelete"
            @node-connect="handleNodeConnect"
            @node-add-child="handleNodeAddChild"
          />
        </template>
        
        <!-- 开始节点自定义样式 -->
        <template>
          <div class="start-node-custom">
            <img src="@/assets/logo.png" alt="" srcset="">
          </div>
        </template>
      </VueFlow>
    </div>
  </div>
</template>

<script>
import { VueFlow } from '@vue-flow/core';
import { Background } from '@vue-flow/background';
import { Controls } from '@vue-flow/controls';
import { MiniMap } from '@vue-flow/minimap';
import '@vue-flow/core/dist/style.css';
import '@vue-flow/core/dist/theme-default.css';
import '@vue-flow/controls/dist/style.css';
import '@vue-flow/minimap/dist/style.css';
import StrategyNode from '../StrategyNode.vue';
import TimeAxisMap from './TimeAxisMap.vue';

export default {
  name: 'StrategyFlowGraph',
  components: {
    VueFlow,
    Background,
    Controls,
    MiniMap,
    StrategyNode,
    TimeAxisMap
  },
  props: {
    // 节点数据
    nodes: {
      type: Array,
      required: true
    },
    // Vue Flow 节点
    vueFlowNodes: {
      type: Array,
      required: true
    },
    // Vue Flow 边
    vueFlowEdges: {
      type: Array,
      required: true
    },
    // Vue Flow 是否准备好
    vueFlowReady: {
      type: Boolean,
      default: false
    },
    // 选中的节点ID
    selectedNodeId: {
      type: Number,
      default: null
    },
    // 时间轴选中的节点ID列表
    timeAxisSelectedNodeIds: {
      type: Array,
      default: () => []
    },
    // 是否只读
    readonly: {
      type: Boolean,
      default: false
    },
    // 是否可以添加新轮次
    canAddNewRound: {
      type: Boolean,
      default: false
    },
    // 是否显示时间轴
    showTimeAxis: {
      type: Boolean,
      default: false
    },
    // // 是否显示缩略图
    // showMiniMap: {
    //   type: Boolean,
    //   default: true
    // }
  },
  data () {
    return {
      showMiniMap: true
    }
  },
  emits: [
    'node-click',
    'node-drag-start',
    'node-drag-stop',
    'connect',
    'edges-delete',
    'edge-click',
    'nodes-change',
    'node-copy',
    'node-delete',
    'node-connect',
    'node-add-child',
    'time-axis-node-click',
    'toggle-time-axis',
    'toggle-minimap',
    'update:nodes',
    'update:edges'
  ],
  computed: {
    localVueFlowNodes: {
      get() {
        return this.vueFlowNodes;
      },
      set(value) {
        this.$emit('update:nodes', value);
      }
    },
    localVueFlowEdges: {
      get() {
        return this.vueFlowEdges;
      },
      set(value) {
        this.$emit('update:edges', value);
      }
    }
  },
  methods: {
    onVueFlowNodeClick(event) {
      this.$emit('node-click', event);
    },
    onVueFlowNodeDragStart(event) {
      this.$emit('node-drag-start', event);
    },
    onVueFlowNodeDragStop(event) {
      this.$emit('node-drag-stop', event);
    },
    onVueFlowConnect(event) {
      this.$emit('connect', event);
    },
    onVueFlowEdgeRemove(event) {
      this.$emit('edges-delete', event);
    },
    onVueFlowEdgeClick(event) {
      this.$emit('edge-click', event);
    },
    onVueFlowNodesChange(changes) {
      this.$emit('nodes-change', changes);
    },
    handleNodeCopy(event) {
      this.$emit('node-copy', event);
    },
    handleNodeDelete(event) {
      this.$emit('node-delete', event);
    },
    handleNodeConnect(event) {
      this.$emit('node-connect', event);
    },
    handleNodeAddChild(event) {
      this.$emit('node-add-child', event);
    },
    handleTimeAxisNodeClick(nodeId) {
      this.$emit('time-axis-node-click', nodeId);
    },
    toggleTimeAxis() {
      this.$emit('toggle-time-axis');
    },
    toggleMiniMap() {
      this.showMiniMap = !this.showMiniMap;
      console.log(this.showMiniMap, 'this.showMiniMap');
      this.$forceUpdate()
    },
  }
};
</script>

<style lang="scss" scoped>
.strategy-flow-graph {
  width: 100%;
  height: 100%;
  display: flex;
  flex-direction: column;

  .mindmap-toolbar {
    display: flex;
    justify-content: space-between;
    align-items: center;
    padding: 10px 15px;
    background: #fff;
    border-bottom: 1px solid #e8e8e8;

    .toolbar-left {
      display: flex;
      align-items: center;
      gap: 15px;

      .toolbar-title {
        font-size: 16px;
        font-weight: 600;
        color: #333;
      }

      .toolbar-tip {
        font-size: 12px;
        color: #999;
      }
    }

    .toolbar-right {
      display: flex;
      gap: 10px;
    }
  }

  .mindmap-container {
    flex: 1;
    position: relative;
    overflow: hidden;
    background: #f5f5f5;

    .vue-flow-container {
      width: 100%;
      height: 100%;
    }
  }
}
</style>

