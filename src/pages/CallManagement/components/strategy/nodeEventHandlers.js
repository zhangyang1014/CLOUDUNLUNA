/**
 * 节点事件处理
 * 处理Vue Flow节点相关的各种事件
 */

export function createNodeEventHandlers(context) {
  return {
    /**
     * 节点操作事件处理 - 复制
     */
    handleNodeCopy(event) {
      if (!event || !event.id) {
        console.warn('Invalid copy event:', event);
        return;
      }
      
      const node = context.nodes.find(n => n.id === Number(event.id));
      if (node) {
        context.copyNode(node);
        context.$nextTick(() => {
          context.syncToVueFlow();
        });
      }
    },

    /**
     * 节点操作事件处理 - 删除
     */
    handleNodeDelete(event) {
      if (!event || !event.id) {
        console.warn('Invalid delete event:', event);
        return;
      }
      
      const node = context.nodes.find(n => n.id === Number(event.id));
      if (node) {
        // deleteNode 方法内部会处理同步到 Vue Flow
        context.deleteNode(node);
      }
    },

    /**
     * 节点操作事件处理 - 连接
     */
    handleNodeConnect(event) {
      if (!event || !event.id) {
        console.warn('Invalid connect event:', event);
        return;
      }
      
      const node = context.nodes.find(n => n.id === Number(event.id));
      if (node) {
        context.startConnection(node);
      }
    },

    /**
     * 节点操作事件处理 - 添加子节点
     */
    handleNodeAddChild(event) {
      if (!event || !event.id) {
        console.warn('Invalid add child event:', event);
        return;
      }
      
      const node = context.nodes.find(n => n.id === Number(event.id));
      if (node) {
        context.addChildNode(node);
        context.$nextTick(() => {
          context.syncToVueFlow();
        });
      }
    },

    /**
     * Vue Flow 节点变化事件处理
     * 拦截Vue Flow的默认删除行为，确保必须经过确认
     * 同时处理开始节点的位置对齐
     */
    onVueFlowNodesChange(changes) {
      // 检查是否有删除操作
      const deleteChanges = changes.filter(change => change.type === 'remove');
      
      if (deleteChanges.length > 0 && !context.isDeletingNode) {
        // 如果Vue Flow试图删除节点，但我们的删除标志为false，说明是Vue Flow的默认行为
        // 需要恢复被删除的节点
        context.$nextTick(() => {
          // 重新同步我们的nodes数据到Vue Flow
          context.syncToVueFlow();
        });
        
        // 提示用户需要使用正确的删除方式
        context.$message.warning('请使用删除按钮删除节点，或选中节点后按Delete键弹出确认对话框');
        return;
      }
      
    }
  };
}

