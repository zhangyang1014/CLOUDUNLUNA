# 策略组件重构指南

## 🎯 重构目标
- 将3000+行的单文件组件拆分为多个小组件
- 保持100%功能还原
- 提高代码可维护性和可读性

## 📋 重构策略

### 阶段1：创建子组件（已完成）
1. ✅ `ConnectionManager.vue` - 连接线管理组件
2. ✅ `NodeManager.vue` - 节点管理组件  
3. ✅ `ConnectionCalculator.js` - 连接线计算工具类

### 阶段2：渐进式迁移（推荐方案）

#### 2.1 先在原文件中引入子组件（零风险）
```vue
<!-- 在 addStrategy.vue 中添加 -->
<template>
  <!-- 原有内容保持不变 -->
  
  <!-- 新增：使用子组件 -->
  <ConnectionManager 
    :connections="connections"
    :custom-connections="customConnections"
    :connection-preview="connectionPreview"
    @delete-connection="deleteCustomConnection"
  />
  
  <NodeManager
    :nodes="nodes"
    :selected-node-id="selectedNodeId"
    :drag-node="dragNode"
    @start-drag="startDrag"
    @select-node="selectNode"
    @node-hover="onNodeHover"
    @node-leave="onNodeLeave"
    @view-details="viewNodeDetails"
    @delete-node="deleteNode"
    @start-connection="startConnection"
    @add-child="addChildNode"
  />
</template>

<script>
// 引入子组件
import ConnectionManager from './ConnectionManager.vue'
import NodeManager from './NodeManager.vue'
import { ConnectionCalculator } from './utils/ConnectionCalculator.js'

export default {
  components: {
    ConnectionManager,
    NodeManager
  },
  // 原有代码保持不变
}
</script>
```

#### 2.2 逐步替换方法调用
```javascript
// 原方法保持不变，新增工具类方法
methods: {
  // 原有方法
  updateConnectionPreview(startNode, endNode) {
    // 使用工具类
    const path = ConnectionCalculator.calculateConnectionPath(startNode, endNode, this.nodes)
    this.connectionPreview = path
  },
  
  // 其他方法逐步迁移...
}
```

### 阶段3：完全拆分（可选）

#### 3.1 创建策略表单组件
```vue
<!-- StrategyForm.vue -->
<template>
  <div class="strategy-form">
    <!-- 策略基本信息表单 -->
  </div>
</template>
```

#### 3.2 创建流程图组件
```vue
<!-- FlowChart.vue -->
<template>
  <div class="flow-chart">
    <svg>
      <ConnectionManager />
      <NodeManager />
    </svg>
  </div>
</template>
```

## 🛡️ 安全措施

### 1. 备份策略
```bash
# 创建备份
cp addStrategy.vue addStrategy.vue.backup
```

### 2. 测试策略
- 每个阶段完成后进行功能测试
- 保持原有测试用例不变
- 逐步验证每个功能点

### 3. 回滚策略
- 如果出现问题，立即恢复备份文件
- 子组件可以独立回滚
- 保持主文件功能完整

## 📊 预期效果

### 文件大小对比
- 原文件：3581行
- 拆分后：
  - 主文件：~2000行
  - ConnectionManager：~80行
  - NodeManager：~200行
  - ConnectionCalculator：~300行
  - 总计：~2580行（减少28%）

### 维护性提升
- 单一职责原则
- 组件复用性
- 代码可读性
- 测试便利性

## 🚀 实施步骤

### 步骤1：测试子组件（零风险）
1. 在主文件中引入子组件
2. 注释掉原有的连接线和节点渲染代码
3. 使用子组件替代
4. 测试功能是否正常

### 步骤2：迁移计算方法（低风险）
1. 将连接线计算方法迁移到工具类
2. 在主文件中调用工具类方法
3. 逐步替换原有方法

### 步骤3：完全拆分（可选）
1. 创建更多子组件
2. 逐步迁移功能
3. 最终简化主文件

## ⚠️ 注意事项

1. **保持接口不变**：确保props和events接口与原组件一致
2. **渐进式迁移**：不要一次性替换所有代码
3. **充分测试**：每个步骤都要进行功能测试
4. **保留备份**：随时可以回滚到原始状态

## 🎯 推荐方案

**建议采用阶段2的渐进式迁移方案**：
- 风险最低
- 可以随时回滚
- 功能100%还原
- 逐步提升代码质量
