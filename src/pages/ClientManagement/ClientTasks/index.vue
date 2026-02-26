<template>
  <div class="client-tasks">
    <div class="page-header">
      <h2>甲方任务</h2>
      <el-button type="primary" icon="Plus" @click="showCreateDialog = true">
        新建任务
      </el-button>
    </div>

    <el-card>
      <div class="task-content">
        <h3>客户任务管理</h3>
        <p>这里将显示特定客户的任务管理和执行情况</p>
      </div>
    </el-card>
  </div>
</template>

<script>
export default {
  name: "ClientTasks",
  data() {
    return {};
  },
};
</script>

<style lang="scss" scoped>
.client-tasks {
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

  .task-content {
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
