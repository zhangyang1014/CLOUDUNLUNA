<template>
  <div class="content">
    <headerPage />
    <Sidebar :is-collapsed="sidebarCollapsed" @sidebar-toggle="handleSidebarToggle" />
    <div class="main-content" :class="{ 'sidebar-collapsed': sidebarCollapsed }">
      <div class="content-wrapper">
        <Breadcrumb :is-collapsed="sidebarCollapsed" @sidebar-toggle="handleSidebarToggle" />
        <appMain />
      </div>
    </div>
  </div>
</template>

<script>
import appMain from '@/Layout/components/appMain'
import headerPage from '@/Layout/components/header'
import Sidebar from '@/components/Sidebar'
import Breadcrumb from '@/components/Breadcrumb'

export default {
  name: 'Layout',
  components: { 
    appMain, 
    headerPage, 
    Sidebar,
    Breadcrumb
  },
  data() {
    return {
      sidebarCollapsed: false
    }
  },
  computed: {

  },
  methods: {
    handleSidebarToggle(isCollapsed) {
      this.sidebarCollapsed = isCollapsed
    }
  }
}
</script>

<style lang="scss" scoped>
.content {
  width: 100%;
  min-height: 100vh;
  // background-color: #131313;
  box-sizing: border-box;
  margin: 0;
  padding-top: 60px;
  padding: 0;
  
  .main-content {
    margin-left: 170px;
    margin-top: 60px;
    transition: margin-left 0.3s ease;
    
    &.sidebar-collapsed {
      margin-left: 64px;
    }
    
    .content-wrapper {
      width: 100%;
      min-height: calc(100vh - 60px);
    }
  }
}

.el-header, .el-footer {
  background-color: #B3C0D1;
  color: #333;
  text-align: center;
  line-height: 60px;
}

.el-aside {
  background-color: #D3DCE6;
  color: #333;
  text-align: center;
  line-height: 200px;
}

.el-main {
  background-color: #E9EEF3;
  color: #333;
  text-align: center;
  line-height: 160px;
}

body > .el-container {
  margin-bottom: 40px;
}

.el-container:nth-child(5) .el-aside,
.el-container:nth-child(6) .el-aside {
  line-height: 260px;
}

.el-container:nth-child(7) .el-aside {
  line-height: 320px;
}
</style>
