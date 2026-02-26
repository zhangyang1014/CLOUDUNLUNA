<template>
  <div class="test-page">
    <h1 style="color: red; font-size: 24px; padding: 20px;">测试页面 - 路由正常工作！</h1>
    <p style="color: blue; font-size: 18px; padding: 20px;">如果你能看到这个页面，说明路由系统正常！</p>
  </div>
</template>

<script>
export default {
  name: 'TestPage',
  mounted() {
    console.log('测试页面已加载')
  }
}
</script>

<style scoped>
.test-page {
  padding: 20px;
}
</style>
