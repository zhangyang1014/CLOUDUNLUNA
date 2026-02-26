'use strict'
const path = require('path')
const defaultSettings = require('./src/settings.js')

function resolve(dir) {
  return path.join(__dirname, dir)
}
const name = defaultSettings.title || '智能语音系统' // page title
const port = process.env.port || process.env.npm_config_port || 8810 // dev port
// 引入等比适配插件
const pxtorem = require('postcss-pxtorem')
// Vue3 兼容配置
const { defineConfig } = require('@vue/cli-service')
module.exports = defineConfig({
  // 基本路径
  publicPath: './',
  outputDir: 'dist',
  assetsDir: 'static',
  lintOnSave: false,
  // CSS 配置
  css: {
    loaderOptions: {
      less: {
        lessOptions: {
          javascriptEnabled: true
        }
      },
      postcss: {
        postcssOptions: {
          plugins: [
            pxtorem({
              rootValue: 14, // 基准大小 baseSize，需要和rem.js中相同
              propList: ['*'], // 转换所有CSS属性
              minPixelValue: 2 // 小于2px的值不会被转换
            })
          ]
        }
      }
    }
  },
  // 生产环境不生成 source map
  productionSourceMap: false,
  // 开发服务器配置
  devServer: {
    port: port,
    open: true,
    proxy: {
      '/api': {
        // target: 'http://192.168.30.49:8086',
        target: 'http://10.24.24.89:8086',
        // target: 'http://192.168.30.75:8086',
        // target: 'http://192.168.30.61:8086',
        changeOrigin: true
      }
    },
    client: {
      overlay: {
        warnings: false,
        errors: true
      }
    }
  },

  // Webpack 配置
  configureWebpack: {
    name: name,
    resolve: {
      alias: {
        '@': resolve('src')
      }
    }
  },

  // 链式配置
  chainWebpack(config) {
    // 移除 Vue2 特有的 preload 配置
    config.plugins.delete('preload')

    // 移除 prefetch 以提升性能
    config.plugins.delete('prefetch')

    // SVG 图标处理
    config.module
      .rule('svg')
      .exclude.add(resolve('src/icons'))
      .end()

    config.module
      .rule('icons')
      .test(/\.svg$/)
      .include.add(resolve('src/icons'))
      .end()
      .use('svg-sprite-loader')
      .loader('svg-sprite-loader')
      .options({
        symbolId: 'icon-[name]'
      })
      .end()

    // sketch 文件处理
    config.module
      .rule('sketch')
      .test(/\.sketch$/)
      .use('sketch-loader')
      .loader('sketch-loader')
      .end()

    // 生产环境优化
    config
      .when(process.env.NODE_ENV !== 'development',
        config => {
          // 移除 Vue2 特有的 ScriptExtHtmlWebpackPlugin
          config.optimization.splitChunks({
            chunks: 'all',
            maxSize: 500000,
            cacheGroups: {
              libs: {
                name: 'chunk-libs',
                test: /[\\/]node_modules[\\/]/,
                priority: 10,
                chunks: 'initial'
              },
              // 注意：Element UI 需要升级到 Element Plus
              elementUI: {
                name: 'chunk-elementUI',
                priority: 20,
                test: /[\\/]node_modules[\\/]_?element-ui(.*)/
              },
              wangeditor: {
                name: 'chunk-wangeditor',
                test: /[\\/]node_modules[\\/]@wangeditor/,
                priority: 30,
                chunks: 'all'
              },
              excel: {
                name: 'chunk-excel',
                test: /[\\/]node_modules[\\/](exceljs|xlsx)/,
                priority: 30,
                chunks: 'all'
              },
              video: {
                name: 'chunk-video',
                test: /[\\/]node_modules[\\/]video\.js/,
                priority: 30,
                chunks: 'all'
              },
              largeLibs: {
                name: 'chunk-large-libs',
                test: /[\\/]node_modules[\\/](html2canvas|html-docx-js-typescript)/,
                priority: 30,
                chunks: 'all'
              },
              vueLibs: {
                name: 'chunk-vue-libs',
                test: /[\\/]node_modules[\\/](vue|vue-router|vuex)/,
                priority: 25,
                chunks: 'all'
              },
              utils: {
                name: 'chunk-utils',
                test: /[\\/]node_modules[\\/](axios|js-cookie|path-to-regexp)/,
                priority: 20,
                chunks: 'all'
              },
              commons: {
                name: 'chunk-commons',
                test: resolve('src/components'),
                minChunks: 3,
                priority: 5,
                reuseExistingChunk: true
              }
            }
          })

          config.optimization.runtimeChunk('single')
        }
      )
  },

  // Vue3 特定配置
  transpileDependencies: true
})

