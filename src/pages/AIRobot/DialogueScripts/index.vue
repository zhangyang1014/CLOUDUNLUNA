<template>
  <div class="dialogue-scripts">
    <div class="page-header">
      <h2>话术文案</h2>
      <el-button type="primary" @click="showCreateDialog = true">
        <el-icon><Plus /></el-icon>新建话术
      </el-button>
    </div>

    <el-card>
      <div class="script-content">
        <h3>话术管理</h3>
        <p>这里将显示话术文案的创建、编辑和管理功能</p>
      </div>
    </el-card>
  </div>
</template>

<script>
export default {
  name: 'DialogueScripts',
  data() {
    return {
      
    }
  }
}
</script>

<style lang="scss" scoped>
.dialogue-scripts {
  padding: 20px;
  background: #f5f5f5;
  min-height: calc(100vh - 60px);
  
  .page-header {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 20px;
    
    h2 {
      margin: 0;
      color: #333;
    }
  }
  
  .script-content {
    text-align: center;
    padding: 50px;
    
    h3 {
      color: #333;
      margin-bottom: 20px;
    }
    
    p {
      color: #666;
    }
  }
}
</style>
