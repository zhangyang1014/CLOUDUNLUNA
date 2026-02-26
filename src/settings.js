// 动态获取环境配置
const getEnvConfig = () => {
  try {
    // 在构建时获取环境变量
    const env = process.env.NODE_ENV || 'development'
    const title = process.env.VUE_APP_TITLE || 'Luna 智能语音系统'
    return { env, title }
  } catch (error) {
    return { env: 'development', title: 'Luna 智能语音系统' }
  }
}

const { env, title } = getEnvConfig()

module.exports = {
  title: title,
  env: env,

  /**
   * @type {boolean} true | false
   * @description Whether fix the header
   */
  fixedHeader: false,

  /**
   * @type {boolean} true | false
   * @description Whether show the logo in sidebar
   */
  sidebarLogo: false
}
