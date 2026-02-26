import router from '@/router'
import axios from 'axios'
import { ElMessage } from 'element-plus'
import envConfig from '@/config/env'

// 使用内存级标志防止同一时间窗口内重复弹出错误提示
let isErrorMessageVisible = false
let isLoginHandling = false
const MESSAGE_SUPPRESS_WINDOW_MS = 1500

function showErrorOnce(message) {
  if (isErrorMessageVisible) return
  isErrorMessageVisible = true
  // 关闭已有消息，确保屏幕上最多只显示一个
  ElMessage.closeAll()
  ElMessage.error(message)
  setTimeout(() => {
    isErrorMessageVisible = false
  }, MESSAGE_SUPPRESS_WINDOW_MS)
}

// 根据环境配置设置baseURL
const getBaseURL = () => {
  if (envConfig.proxyEnabled) {
    // 开发环境使用代理
    return envConfig.apiBaseUrl
  } else {
    // 生产/测试环境使用完整URL
    return envConfig.apiUrl
  }
}

const Axios = axios.create({
  baseURL: getBaseURL(),
  timeout: 120000,
  headers: {
    'Content-Type': 'application/json'
  }
})
Axios.interceptors.request.use(
  (config) => {
    if (window.localStorage['x-auth-token']) {
      config.headers.common['token'] = window.localStorage.getItem(
        'x-auth-token'
      )
    }
    return config
  },
  (error) => Promise.reject(error)
)

Axios.interceptors.response.use(
  (response) => {
    const res = response.data
    if (response.data.code === '02') {
      if (!isLoginHandling) {
        isLoginHandling = true
        showErrorOnce('登陆超时,请重新登陆')
        router.replace({ path: '/login' })
        localStorage.setItem('tips', true)
        // 一段时间后允许再次提示（避免永久锁死）
        setTimeout(() => {
          isLoginHandling = false
        }, 2000)
      }
      return res
    } else if (response.data.code !== '200') {
      showErrorOnce(response.data.message || '系统错误')
      return response
    } else {
      localStorage.removeItem('tips')
      return response.data
    }
  },
  (error) => {
    showErrorOnce('系统错误')
    return Promise.reject(error)
  }
)

export default Axios
