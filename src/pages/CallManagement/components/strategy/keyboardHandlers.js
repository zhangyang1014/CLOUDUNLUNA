/**
 * 键盘事件处理
 * 处理Delete/Backspace键删除节点的逻辑
 */

export function createKeyboardHandler(context) {
  return {
    /**
     * 处理键盘事件（Delete/Backspace键）
     */
    handleKeyDown(event) {
      // 只在对话框显示且焦点不在输入框时处理删除键
      if (!context.show) return;
      
      // 处理 Delete 或 Backspace 键
      if (event.key === 'Delete' || event.key === 'Backspace') {
        // 检查是否在输入框或文本区域中（避免误删）
        const target = event.target;
        const isInput = target.tagName === 'INPUT' || 
                        target.tagName === 'TEXTAREA' || 
                        target.isContentEditable ||
                        target.closest('.el-input__inner') ||
                        target.closest('.el-textarea__inner');
        
        if (isInput) return;
        
        // 立即阻止默认行为和事件传播，防止Vue Flow处理
        event.preventDefault();
        event.stopPropagation();
        event.stopImmediatePropagation();
        
        // 检查是否有选中的节点
        if (context.selectedNode && context.selectedNode.index !== 1) {
          // 使用和删除按钮相同的逻辑（会弹出确认对话框）
          context.deleteNode(context.selectedNode);
        } else if (context.selectedNode && context.selectedNode.index === 1) {
          // 第一轮节点不能删除
          context.$message.warning('第一轮节点不能删除');
        } else {
          // 没有选中节点
          context.$message.info('请先选中要删除的节点');
        }
      }
    }
  };
}

