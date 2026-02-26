# 全局面包屑组件

## 功能特性

- ✅ 自动根据路由生成面包屑导航
- ✅ 展开/收起功能
- ✅ 全局状态管理（使用Vuex）
- ✅ 响应式设计
- ✅ 支持自定义样式

## 使用方法

### 1. 基本使用

```vue
<template>
  <div class="page">
    <!-- 直接使用，无需导入 -->
    <Breadcrumb @toggle-collapse="handleBreadcrumbToggle" />
    
    <!-- 页面内容 -->
    <div class="page-content">
      <!-- ... -->
    </div>
  </div>
</template>

<script>
export default {
  methods: {
    handleBreadcrumbToggle(isCollapsed) {
      console.log('面包屑展开状态:', isCollapsed)
      // 可以在这里添加其他逻辑
    }
  }
}
</script>
```

### 2. 路由配置

面包屑会自动根据路由的 `meta.title` 生成，确保路由配置如下：

```javascript
{
  path: 'call-management',
  name: 'call-management',
  meta: {
    title: '触达管理',
    icon: 'el-icon-phone',
    hidden: false  // 设置为 true 可隐藏该路由
  },
  children: [
    {
      path: 'outreach-tasks',
      name: 'call-management-outreach-tasks',
      component: () => import('@/pages/CallManagement/OutreachTasks/index.vue'),
      meta: {
        title: '触达任务',
        icon: 'el-icon-tickets',
        hidden: false
      }
    }
  ]
}
```

### 3. 状态管理

组件使用Vuex管理展开/收起状态：

```javascript
// 获取状态
this.$store.getters['breadcrumb/breadcrumbCollapsed']

// 设置状态
this.$store.dispatch('breadcrumb/toggleBreadcrumbCollapse', true)
```

## 样式自定义

组件支持通过CSS变量自定义样式：

```scss
.breadcrumb-container {
  --breadcrumb-color: #999;
  --breadcrumb-active-color: #333;
  --breadcrumb-hover-color: #07816A;
  --collapse-btn-color: #666;
  --collapse-btn-hover-color: #07816A;
}
```

## 事件

| 事件名 | 说明 | 参数 |
|--------|------|------|
| toggle-collapse | 展开/收起状态改变时触发 | isCollapsed: boolean |

## 注意事项

1. 确保路由配置中包含 `meta.title` 字段
2. 需要隐藏的路由设置 `meta.hidden: true`
3. 组件已全局注册，无需手动导入
4. 状态会在页面刷新后重置
