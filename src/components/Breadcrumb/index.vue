<template>
  <div class="breadcrumb-container">
    <!-- 展开收起按钮 -->
    <div class="sidebar-toggle">
      <el-button
        type="text"
        @click="toggleSidebar"
        class="toggle-btn"
        :title="isCollapsed ? '展开侧边栏' : '收起侧边栏'"
      >
        <el-icon v-if="isCollapsed"><Expand /> </el-icon>
        <el-icon v-else><Fold /> </el-icon>
      </el-button>
    </div>
    <el-breadcrumb separator="/" class="breadcrumb">
      <el-breadcrumb-item
        v-for="(item, index) in breadcrumbList"
        :key="index"
        :class="{ 'is-active': index === breadcrumbList.length - 1 }"
      >
        <span 
          v-if="index === breadcrumbList.length - 1"
        >
          {{ item.title }}
        </span>
        <router-link 
          v-else
          :to="item.name ? { name: item.name } : item.path"
          class="breadcrumb-link"
        >
          {{ item.title }}
        </router-link>
      </el-breadcrumb-item>
    </el-breadcrumb>
  </div>
</template>

<script>
export default {
  name: "Breadcrumb",
  props: {
    isCollapsed: {
      type: Boolean,
      default: false,
    },
  },
  data() {
    return {};
  },
  computed: {
    breadcrumbList() {
      const route = this.$route;
      const breadcrumbList = [];

      // 如果当前路由有parent字段，先添加父级
      if (route.meta && route.meta.parent) {
        breadcrumbList.push({
          title: route.meta.parent,
          path: this.getParentPath(route.meta.parent),
          name: this.getParentName(route.meta.parent),
        });
      }

      // 如果是从触达任务跳转过来的任务明细，添加触达任务到面包屑
      if (route.name === 'call-management-task-details-from-outreach') {
        breadcrumbList.push({
          title: '触达任务',
          path: '/call-management/outreach-tasks',
          name: 'call-management-outreach-tasks',
        });
      }

      // 添加当前路由
      if (route.meta && route.meta.title && !route.meta.hidden) {
        breadcrumbList.push({
          title: route.meta.title,
          path: route.path,
          name: route.name,
        });
      }

      return breadcrumbList;
    },
    currentPageTitle() {
      // 获取当前页面标题
      const route = this.$route;
      if (route.meta && route.meta.title) {
        return route.meta.title;
      }
      return "仪表盘";
    },
  },
  methods: {
    getParentPath(parentName) {
      // 根据父级名称返回对应的路径
      const parentPathMap = {
        触达管理: "/call-management/outreach-tasks",
        AI机器人: "/ai-robot/robot",
        甲方管理: "/client-management/client-list",
      };
      return parentPathMap[parentName] || "#";
    },
    getParentName(parentName) {
      // 根据父级名称返回对应的路由名称（返回第一个子路由）
      const parentNameMap = {
        触达管理: "call-management-outreach-tasks",
        AI机器人: "ai-robot-robot",
        甲方管理: "client-management-client-list",
      };
      return parentNameMap[parentName] || "";
    },
    toggleSidebar() {
      // this.isCollapsed = !this.isCollapsed;
      this.$emit("sidebar-toggle", !this.isCollapsed);
    },
  },
};
</script>

<style lang="scss" scoped>
.breadcrumb-container {
  background: #fff;
  padding: 12px 20px;
  margin-bottom: 0;
  border-bottom: 1px solid #e8e8e8;
  width: 100%;
  display: flex;
  align-items: center;

  .breadcrumb {
    font-size: 14px;
    margin: 0;

    .el-breadcrumb__item {
      .el-breadcrumb__inner {
        color: #999;
        transition: color 0.3s;
        font-size: 14px;

        &:hover {
          color: #07816a;
        }
      }

      &.is-active {
        .el-breadcrumb__inner {
          color: #333;
          font-weight: 500;
        }
      }

      &:not(.is-active) {
        .el-breadcrumb__inner {
          &:hover {
            color: #07816a;
          }
        }
      }
    }

    .breadcrumb-link {
      color: #999;
      text-decoration: none;
      transition: color 0.3s;

      &:hover {
        color: #07816a;
      }
    }

    .el-breadcrumb__separator {
      color: #ccc;
      margin: 0 8px;
    }
  }

  .sidebar-toggle {
    margin-left: 20px;

    .toggle-btn {
      color: #666;
      font-size: 16px;
      padding: 4px 8px;
      border-radius: 4px;

      &:hover {
        color: #07816a;
        background: rgba(7, 129, 106, 0.1);
      }

      i {
        font-size: 16px;
      }
    }
  }
}
</style>
