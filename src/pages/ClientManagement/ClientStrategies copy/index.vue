<template>
  <div class="client-strategies">
    <div class="page-header">
      <h2>甲方策略</h2>
      <el-button type="primary" icon="Plus" @click="showCreateDialog = true">
         新建策略
      </el-button>
    </div>

    <el-card>
      <div class="strategy-content">
        <h3>客户策略管理</h3>
        <p>这里将显示针对特定客户的策略配置和管理</p>
      </div>
    </el-card>
  </div>
</template>

<script>
export default {
  name: 'ClientStrategies',
  data() {
    return {
      
    }
  }
}
</script>

<style lang="scss" scoped>
.client-strategies {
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
  
  .strategy-content {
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
