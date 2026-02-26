<template>
  <el-config-provider :locale="zhCn">
    <div id="ref-app">
      <router-view v-slot="{ Component }">
        <transition>
          <component :is="Component" />
        </transition>
      </router-view>
    </div>
  </el-config-provider>
</template>

<script setup>
import zhCn from "element-plus/dist/locale/zh-cn.mjs";
</script>

<style lang="scss">
#ref-app {
  font-family: PingFang TC, PingFang TC;
  font-size: 14px;
}
:deep() {
  .el-pagination {
    .el-pager {
      li:hover {
        color: red !important;
      }
    }
  }
}
</style>
