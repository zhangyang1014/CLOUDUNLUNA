# JS和CSS提取使用指南

## 📁 已创建的文件

### 1. 连接线计算工具类
**文件路径**: `src/pages/CallManagement/utils/connectionCalculator.js`

**功能**: 包含所有连接线相关的数学计算方法
- `getNodeIntersections()` - 计算射线与矩形交点
- `checkIfLineIntersectsNodes()` - 检查连接线是否与节点相交
- `calculateConnectionPreview()` - 计算连接预览线路径
- `createBezierPath()` - 创建贝塞尔曲线路径

### 2. 样式文件
**文件路径**: `src/pages/CallManagement/styles/addStrategy.scss`

**功能**: 包含所有组件相关的样式
- 对话框布局样式
- 节点样式
- 连接线样式
- 响应式设计

## 🔧 如何在原文件中使用

### 步骤1: 引入连接线计算工具类

```javascript
// 在 addStrategy.vue 的 script 部分添加
import { ConnectionCalculator } from './utils/connectionCalculator.js'

export default {
  // ... 其他代码
  
  methods: {
    // 替换原有的 updateConnectionPreview 方法
    updateConnectionPreview(startNode, endNode) {
      const path = ConnectionCalculator.calculateConnectionPreview(startNode, endNode, this.nodes)
      this.connectionPreview = path
    },
    
    // 替换原有的 createCustomConnection 方法
    createCustomConnection(startNode, endNode) {
      // 检查是否已存在连接
      const existingConnection = this.customConnections.find(conn => 
        conn.from === startNode.id && conn.to === endNode.id
      );
      
      if (existingConnection) {
        this.$message.warning('连接已存在');
        return;
      }
      
      // 使用工具类计算路径
      const path = ConnectionCalculator.calculateConnectionPreview(startNode, endNode, this.nodes)
      
      this.customConnections.push({
        from: startNode.id,
        to: endNode.id,
        fromNode: startNode,
        toNode: endNode,
        path: path
      });
      
      this.updateNodeConnectionInfo(endNode);
      this.$message.success('连接创建成功');
    },
    
    // 可以删除以下方法，因为已经移到工具类中：
    // - getNodeIntersections()
    // - getLineIntersection()
    // - isPointOnLineSegment()
    // - checkIfLineIntersectsNodes()
    // - lineIntersectsRect()
  }
}
```

### 步骤2: 引入样式文件

```vue
<!-- 在 addStrategy.vue 的 style 部分替换 -->
<style lang="scss" scoped>
@use './styles/addStrategy.scss';

/* 如果需要添加额外的样式，可以在这里添加 */
</style>
```

## 📊 优化效果

### 文件大小减少
- **原文件**: 3581行
- **提取后**:
  - 主文件: ~3200行 (减少约380行)
  - connectionCalculator.js: ~300行
  - addStrategy.scss: ~200行
  - **总计**: ~3700行 (但代码更模块化)

### 维护性提升
- ✅ 连接线计算逻辑独立，易于测试
- ✅ 样式文件独立，易于维护
- ✅ 工具类可以在其他组件中复用
- ✅ 代码职责更清晰

## 🛡️ 安全措施

### 1. 渐进式替换
```javascript
// 可以先保留原方法，新增工具类方法
methods: {
  // 原方法保留
  updateConnectionPreview_old(startNode, endNode) {
    // ... 原有代码
  },
  
  // 新方法使用工具类
  updateConnectionPreview(startNode, endNode) {
    return ConnectionCalculator.calculateConnectionPreview(startNode, endNode, this.nodes)
  }
}
```

### 2. 测试验证
- 替换一个方法后立即测试功能
- 确保连接线绘制正常
- 确保箭头指向准确
- 确保绕行逻辑正确

### 3. 回滚准备
- 保留原方法的备份
- 如果出现问题，可以快速回滚

## 🚀 推荐实施步骤

### 第一步: 引入工具类（低风险）
1. 在script中引入 `ConnectionCalculator`
2. 替换 `updateConnectionPreview` 方法
3. 测试连接预览功能

### 第二步: 替换更多方法（中风险）
1. 替换 `createCustomConnection` 方法
2. 替换 `updateAllCustomConnections` 方法
3. 测试所有连接线功能

### 第三步: 引入样式文件（低风险）
1. 引入 `addStrategy.scss`
2. 删除原有的style内容
3. 测试样式显示

### 第四步: 清理代码（可选）
1. 删除已迁移的方法
2. 优化代码结构
3. 添加注释说明

## ⚠️ 注意事项

1. **保持接口一致**: 确保工具类方法的参数和返回值与原方法一致
2. **充分测试**: 每个步骤都要测试相关功能
3. **渐进替换**: 不要一次性替换所有方法
4. **保留备份**: 随时可以回滚到原始状态

这个方案的优势是**风险极低**，可以逐步替换，随时回滚，同时显著提升代码的可维护性！
