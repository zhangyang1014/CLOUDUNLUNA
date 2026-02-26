/**
 * 历史记录管理
 * 处理撤销/重做功能
 */

export function createHistoryManager(context) {
  return {
    /**
     * 保存当前状态到历史记录
     */
    saveHistory() {
      if (context.isRestoringHistory) return; // 恢复历史时不保存
      
      // 创建深拷贝快照
      const snapshot = {
        nodes: JSON.parse(JSON.stringify(context.nodes)),
        customConnections: JSON.parse(JSON.stringify(context.customConnections)),
        selectedNodeId: context.selectedNodeId,
        currentRound: context.currentRound,
        startNodePosition: JSON.parse(JSON.stringify(context.startNodePosition)), // 保存开始节点位置
        timestamp: Date.now()
      };
      
      // 删除当前索引之后的所有历史记录（分支历史）
      if (context.historyIndex < context.history.length - 1) {
        context.history = context.history.slice(0, context.historyIndex + 1);
      }
      
      // 添加新快照
      context.history.push(snapshot);
      
      // 限制历史记录数量
      if (context.history.length > context.maxHistorySize) {
        context.history.shift();
      } else {
        context.historyIndex++;
      }
    },
    
    /**
     * 撤回到上一步
     */
    undo() {
      if (!context.canUndo) {
        context.$message.warning('没有可撤回的操作');
        return;
      }
      
      context.historyIndex--;
      context.restoreHistory(context.history[context.historyIndex]);
      context.$message.success('已撤回上一步操作');
    },
    
    /**
     * 重做下一步
     */
    redo() {
      if (!context.canRedo) {
        context.$message.warning('没有可重做的操作');
        return;
      }
      
      context.historyIndex++;
      context.restoreHistory(context.history[context.historyIndex]);
      context.$message.success('已重做操作');
    },
    
    /**
     * 恢复历史记录
     */
    restoreHistory(snapshot) {
      context.isRestoringHistory = true;
      
      // 恢复节点数据
      context.nodes = JSON.parse(JSON.stringify(snapshot.nodes));
      
      // 恢复自定义连接
      context.customConnections = JSON.parse(JSON.stringify(snapshot.customConnections));
      
      // 恢复选中状态
      context.selectedNodeId = snapshot.selectedNodeId;
      context.currentRound = snapshot.currentRound;
      
      // 恢复开始节点位置（如果快照中有保存）
      if (snapshot.startNodePosition) {
        context.startNodePosition = JSON.parse(JSON.stringify(snapshot.startNodePosition));
      }
      
      // 同步到左侧配置面板
      context.syncNodeToLeftConfig();
      
      // 同步到 Vue Flow
      context.$nextTick(() => {
        context.syncToVueFlow();
        context.isRestoringHistory = false;
      });
    },
    
    /**
     * 清空历史记录
     */
    clearHistory() {
      context.history = [];
      context.historyIndex = -1;
    },
    
    /**
     * 初始化历史记录（保存初始状态）
     */
    initHistory() {
      context.clearHistory();
      context.saveHistory();
    }
  };
}

