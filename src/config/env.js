/**
 * 环境配置管理
 * 根据不同的环境加载不同的配置
 */

// 获取当前环境
const env = process.env.NODE_ENV || 'development'

// 环境配置
const configs = {
  development: {
    // 开发环境配置
    apiBaseUrl: process.env.VUE_APP_BASE_API || '/api',
    apiUrl: process.env.VUE_APP_PROXY_TARGET || 'http://10.24.24.89:8086/api/',
    title: process.env.VUE_APP_TITLE || 'Luna 智能语音系统 - 开发环境',
    proxyEnabled: process.env.VUE_APP_PROXY_ENABLED === 'true',
    timezone: process.env.VUE_APP_TIMEZONE || 'America/Mexico_City',
    debug: true
  },
  test: {
    // 测试环境配置
    apiBaseUrl: process.env.VUE_APP_BASE_API || '/api',
    apiUrl: process.env.VUE_APP_API_URL || 'https://test-api.luna-system.com/api',
    title: process.env.VUE_APP_TITLE || 'Luna 智能语音系统 - 测试环境',
    proxyEnabled: false,
    timezone: process.env.VUE_APP_TIMEZONE || 'America/Mexico_City',
    debug: true
  },
  production: {
    // 生产环境配置
    apiBaseUrl: process.env.VUE_APP_BASE_API || '/prod',
    apiUrl: process.env.VUE_APP_API_URL || 'https://api.luna-system.com/prod',
    title: process.env.VUE_APP_TITLE || 'Luna 智能语音系统',
    proxyEnabled: false,
    timezone: process.env.VUE_APP_TIMEZONE || 'America/Mexico_City',
    debug: false
  }
}

// 导出当前环境配置
export default configs[env]

// 导出所有配置（用于调试）
export { configs }

// 导出环境判断方法
export const isDev = env === 'development'
export const isTest = env === 'test'
export const isProd = env === 'production'

