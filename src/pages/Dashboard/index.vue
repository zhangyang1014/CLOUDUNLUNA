<template>
  <div class="dashboard">
    <!-- 页面标题 -->
    <div class="page-header">
      <h2>仪表盘</h2>
    </div>
    
    <div class="dashboard-content">
      <div>开发中。。。</div>
    </div>
  </div>
</template>

<script>
export default {
  name: 'Dashboard',
  data() {
    return {

    }
  },
  mounted() {
  },
  methods: {

  }
}
</script>

<style lang="scss" scoped>
.dashboard {
  padding: 20px;
  background: #f5f5f5;
  min-height: calc(100vh - 60px);
  
  .page-header {
    margin-bottom: 16px;
    
    h2 {
      margin: 0;
      color: #333;
      font-size: 24px;
      font-weight: 600;
      line-height: 1.2;
    }
  }
  
  .dashboard-content {
    background: #fff;
    padding: 20px;
    border-radius: 6px;
    box-shadow: 0 1px 3px rgba(0,0,0,0.1);
  }
}
</style>
