<template>
  <div class="sidebar" :class="{ 'sidebar-collapsed': isCollapsed }">
    <el-menu
      :default-active="activeMenuPath"
      class="el-menu-vertical-demo"
      background-color="#FFFFFF"
      text-color="#333"
      active-text-color="#07816A"
      :collapse="isCollapsed"
      style="border: none; width: 100%; background: #ffffff"
    >
      <template v-for="route in menuRoutes">
        <!-- 没有子菜单的路由 -->
        <el-menu-item
          v-if="!route.children && !route.meta.hidden"
          :key="route.name"
          :index="'/' + route.path"
          @click="handleMenuClick(route)"
          :title="isCollapsed ? route.meta.title : ''"
        >
          <el-icon>
            <component :is="route.meta.icon" />
          </el-icon>
          <span v-if="!isCollapsed" class="menu-text">{{
            route.meta.title
          }}</span>
        </el-menu-item>

        <!-- 有子菜单的路由 -->
        <el-sub-menu
          v-else-if="route.children && route.children.length > 0"
          :key="route.title"
          :index="route.title"
        >
          <template #title>
            <el-icon>
              <component :is="route.icon" />
            </el-icon>
            <span v-if="!isCollapsed" class="menu-text">{{ route.title }}</span>
          </template>
          <el-menu-item
            v-for="child in route.children"
            :key="child.name"
            :index="'/' + child.path"
            @click="handleMenuClick(child)"
            v-show="!child.meta.hidden"
          >
            {{ child.meta.title }}
          </el-menu-item>
        </el-sub-menu>
      </template>
    </el-menu>
  </div>
</template>

<script>
import { asyncRoutes } from "@/router";

export default {
  name: "Sidebar",
  props: {
    isCollapsed: {
      type: Boolean,
      default: false,
    },
  },
  data() {
    return {
      menuRoutes: [],
    };
  },
  computed: {
    activeMenuPath() {
      // 如果当前路由有 activeMenu 配置，使用它来高亮菜单
      if (this.$route.meta && this.$route.meta.activeMenu) {
        const activeRoute = this.findRouteByName(this.$route.meta.activeMenu);
        if (activeRoute) {
          return '/' + activeRoute.path;
        }
      }
      return this.$route.path;
    },
  },
  mounted() {
    this.initMenuRoutes();
  },
  methods: {
    initMenuRoutes() {
      // 从路由配置中获取菜单项
      const rootRoute = asyncRoutes[0];
      if (rootRoute && rootRoute.children) {
        const allRoutes = rootRoute.children.filter(
          (route) => !route.meta.hidden
        );

        // 按父级分组
        const groupedRoutes = {};
        allRoutes.forEach((route) => {
          if (route.meta.parent) {
            if (!groupedRoutes[route.meta.parent]) {
              groupedRoutes[route.meta.parent] = {
                title: route.meta.parent,
                icon: this.getParentIcon(route.meta.parent),
                children: [],
              };
            }
            groupedRoutes[route.meta.parent].children.push(route);
          } else {
            // 没有父级的直接显示
            groupedRoutes[route.name] = route;
          }
        });

        this.menuRoutes = Object.values(groupedRoutes);
      }
    },
    getParentIcon(parentName) {
      const iconMap = {
        触达管理: "Phone",
        AI机器人: "Cpu",
        甲方管理: "User",
      };
      return iconMap[parentName] || "el-icon-menu";
    },
    findRouteByName(name) {
      const rootRoute = asyncRoutes[0];
      if (rootRoute && rootRoute.children) {
        return rootRoute.children.find(route => route.name === name);
      }
      return null;
    },
    handleMenuClick(route, parentPath = "") {
      let fullPath = route.path;
      if (parentPath) {
        fullPath = "/" + parentPath + "/" + route.path;
      } else {
        fullPath = "/" + route.path;
      }

      this.$router.push(fullPath);
    },
  },
};
</script>

<style lang="scss" scoped>
.sidebar {
  position: fixed;
  left: 0;
  top: 60px;
  width: 170px;
  height: 100vh;
  background: #ffffff;
  box-shadow: 0px 2px 8px 0px rgba(0, 0, 0, 0.15);
  z-index: 1000;
  transition: width 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  overflow: hidden;

  &.sidebar-collapsed {
    width: 64px;
  }

  .icon {
    font-size: 14px;
    transition: all 0.3s ease;
  }

  .menu-text {
    transition: opacity 0.3s ease, transform 0.3s ease;
    display: inline-block;
  }
}

:deep() {
  .el-menu-item,
  .el-sub-menu__title {
    height: 48px !important;
    line-height: 48px !important;
    padding-top: 0 !important;
    padding-bottom: 0 !important;
    font-size: 14px;
    color: #333 !important;
  }
}

:deep() {
  .el-sub-menu .el-menu-item {
    padding-left: 50px !important;
    background-color: transparent !important;
    color: #333 !important;
    min-width: auto !important;
  }
}

:deep() {
  .el-sub-menu .el-menu-item.is-active,
  .el-sub-menu .el-menu-item:hover {
    background: rgba(7, 129, 106, 0.1) !important;
    border-right: 3px solid #07816a !important;
    color: #07816a !important;
  }
}
:deep() {
  .el-menu .el-menu--inline {
    background-color: transparent !important;
    box-shadow: none !important;
    padding-left: 0 !important;
  }
}

:deep() {
  .el-menu .el-sub-menu__title {
    font-weight: bold;
    color: #333 !important;
  }
}

:deep() {
  .el-menu .el-sub-menu__title:hover {
    background: rgba(7, 129, 106, 0.1) !important;
    border-right: 3px solid #07816a !important;
    color: #07816a !important;
  }
}

:deep() {
  .el-menu .el-menu-item.is-active {
    width: 100%;
    background: rgba(7, 129, 106, 0.1) !important;
    border-right: 3px solid #07816a !important;
    color: #07816a !important;
  }
}

:deep() {
  .el-menu .el-menu-item {
    background-color: transparent !important;
    color: #333 !important;
  }
}

:deep() {
  .el-menu .el-menu-item:hover {
    background: rgba(7, 129, 106, 0.1) !important;
    border-right: 3px solid #07816a !important;
    color: #07816a !important;
  }
}

/* 收起状态下的样式优化 */
:deep() {
  .sidebar-collapsed {
    .el-menu-item,
    .el-sub-menu__title {
      text-align: center !important;
      padding: 0 20px !important;
      justify-content: center !important;
    }

    .el-sub-menu .el-menu-item {
      padding-left: 20px !important;
    }

    .el-menu--collapse .el-sub-menu .el-menu-item {
      padding-left: 20px !important;
    }

    .el-menu--collapse .el-sub-menu__title {
      padding: 0 20px !important;
    }

    /* 确保收起时菜单项居中显示 */
    .el-menu-item .icon,
    .el-subm-enu__title .icon {
      margin-right: 0 !important;
    }
  }
}

/* Element UI 菜单收起时的过渡效果 */
:deep() {
  .el-menu--collapse {
    .el-menu-item,
    .el-sub-menu__title {
      transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1) !important;
    }
  }
}
</style>
