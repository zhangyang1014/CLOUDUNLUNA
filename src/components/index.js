import Breadcrumb from './Breadcrumb'
import BaseTable from './BaseTable/BaseTable.vue'

// 全局组件注册
const components = {
  Breadcrumb,
  BaseTable
}

// 定义 install 方法，接收 Vue 作为参数
const install = function(Vue) {
  // 判断是否安装
  if (install.installed) return
  install.installed = true
  
  // 遍历注册全局组件
  Object.keys(components).forEach(key => {
    Vue.component(key, components[key])
  })
}

// 判断是否是直接引入文件，如果是，就不用调用 Vue.use()
if (typeof window !== 'undefined' && window.Vue) {
  install(window.Vue)
}

export default {
  install,
  ...components
}
