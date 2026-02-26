import Vue from 'vue'
import { createApp } from 'vue'
import App from './App.vue'
import ElementUI from 'element-plus'
import 'element-plus/dist/index.css';
import JsEncrypt from 'jsencrypt'
import * as ElementPlusIconsVue from '@element-plus/icons-vue'

// import uploader from 'vue-simple-uploader'
// Vue.use(uploader)
// 适配
import '@/styles/index.scss' // global css
import './rem'
import store from './store'
import router from './router'
import components from './components'
const app = createApp(App)

// 忽略 ResizeObserver 相关错误（这是浏览器的已知问题，不影响功能）
window.addEventListener('error', e => {
  if (e.message && (
    e.message.includes('ResizeObserver') ||
    e.message.includes('ResizeObserver loop completed with undelivered notifications')
  )) {
    e.stopImmediatePropagation()
    return false
  }
})

app.use(router).use(store).use(ElementUI).use(components).mount('#app')

for (const [key, component] of Object.entries(ElementPlusIconsVue)) {
  app.component(key, component)
}

app.config.globalProperties.$jsEncrypt = JsEncrypt

