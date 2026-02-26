<template>
  <div class="login-container">
    <div class="login-background">
      <div class="login-form-wrapper">
        <div class="login-form">
          <div class="login-header">
            <div class="logo">
              <img src="@/assets/logo.png" alt="Luna Voice System" />
            </div>
            <h2 class="title">Luna 智能语音系统</h2>
            <p class="subtitle">欢迎登录管理系统</p>
          </div>
          
          <el-form 
            :model="loginForm" 
            :rules="loginRules" 
            ref="loginForm" 
            class="login-form-content"
            @keyup.enter="handleLogin"
          >
            <el-form-item prop="username">
              <el-input
                v-model="loginForm.username"
                placeholder="请输入用户名"
                prefix-icon="User"
                size="large"
                maxlength="50"
                clearable
              />
            </el-form-item>
            
            <el-form-item prop="password">
              <el-input
                v-model="loginForm.password"
                type="password"
                placeholder="请输入密码"
                prefix-icon="Lock"
                size="large"
                maxlength="50"
                show-password
                clearable
              />
            </el-form-item>
            
            <!-- <el-form-item prop="captcha" v-if="showCaptcha">
              <div class="captcha-wrapper">
                <el-input
                  v-model="loginForm.captcha"
                  placeholder="请输入验证码"
                  prefix-icon="el-icon-picture"
                  size="large"
                  style="width: 60%"
                />
                <div class="captcha-image" @click="refreshCaptcha">
                  <img :src="captchaImage" alt="验证码" />
                </div>
              </div>
            </el-form-item> -->
            
            <el-form-item>
              <!-- <div class="login-options">
                <el-checkbox v-model="rememberMe">记住我</el-checkbox>
                <el-link type="primary" :underline="false">忘记密码？</el-link>
              </div> -->
            </el-form-item>
            
            <el-form-item>
              <el-button 
                type="primary" 
                size="large" 
                :loading="loading"
                @click="handleLogin"
                class="login-button"
              >
                {{ loading ? '登录中...' : '登录' }}
              </el-button>
            </el-form-item>
          </el-form>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
import { login, publicKey } from './lib'
import JsEncrypt from 'jsencrypt'
export default {
  name: 'Login',
  data() {
    return {
      loading: false,
      rememberMe: false,
      showCaptcha: false,
      captchaImage: '',
      publicInfo: {},
      loginForm: {
        // username: '',
        // password: '',
        username: 'admin',
        password: '8e8c0a68f0',
        // captcha: ''
      },
      loginRules: {
        username: [
          { required: true, message: '请输入用户名', trigger: 'blur' },
          // { min: 3, max: 20, message: '用户名长度在 3 到 20 个字符', trigger: 'blur' }
        ],
        password: [
          { required: true, message: '请输入密码', trigger: 'blur' },
          // { min: 6, max: 20, message: '密码长度在 6 到 20 个字符', trigger: 'blur' }
        ],
        captcha: [
          { required: true, message: '请输入验证码', trigger: 'blur' }
        ]
      }
    }
  },
  mounted() {
    this.getPublicKey()
    // 检查是否已登录
    this.checkLoginStatus()
    // 加载记住的用户名
    this.loadRememberedUser()
  },
  methods: {
    handleLogin() {
      this.$refs.loginForm.validate((valid) => {
        if (valid) {
          this.loading = true
          
          const loginData = {
            username: this.loginForm.username,
            password: this.loginForm.password,
            // password: 'N3iGSwKBQSagXDPP8bq1CvPfHG7HHlF3qc2I1NkJDP61Mk9kmSTx27L0H6tH5TEhBVKrQAw7OknVW8LKzbSLL8MAj+t95VFny3+gTaF0I/f+oZzXA67Hr705b+/CgBcG7dHGKnllLa5dymlGI+nde4az/XHMPajWXjh89goheTQ='
          }
          let publicKey = this.publicInfo
          let jse = new JsEncrypt();
          jse.setPublicKey(publicKey);
          console.log(loginData, 'loginData');
          
          const encodedString = btoa(jse.encrypt(loginData.password))
          console.log(jse.encrypt(loginData.password), '加密')
          console.log(encodedString, 'encodedString')
          // 如果有验证码，添加到请求数据中
          if (this.showCaptcha) {
            loginData.captcha = this.loginForm.captcha
          }
          
          login({...loginData, password: jse.encrypt(loginData.password)}).then(res => {
            console.log('登录响应:', res)
            this.loading = false
            
            if (res && res.code == '200') {
              this.$message.success('登录成功')
              // 保存登录状态
              this.saveLoginStatus(res.data)
              
              // 处理记住我功能
              this.handleRememberMe()
              
              // 跳转到主页
              this.$router.push('/')
            } else {
              // this.$message.error(res?.message || '登录失败')
              this.showCaptcha = true
              this.refreshCaptcha()
            }
          }).catch(error => {
            console.error('登录错误:', error)
            this.loading = false
            // this.$message.error('登录失败，请检查网络连接')
            this.showCaptcha = true
            this.refreshCaptcha()
          })
        }
      })
    },
    getPublicKey () {
      publicKey().then(res => {
        this.publicInfo = res?.data?.key
        console.log(this.publicInfo,res, 'publicKey');
      })
    },
    checkLoginStatus() {
      const token = localStorage.getItem('token')
      if (token) {
        this.$router.push('/')
      }
    },
    
    saveLoginStatus(data) {
      console.log(data, 'data');
      
      localStorage.setItem('x-auth-token', data.token)
      localStorage.setItem('authId', data.authId)
      localStorage.setItem('userInfo', JSON.stringify(data))
    },
    
    loadRememberedUser() {
      const rememberedUser = localStorage.getItem('rememberedUser')
      const rememberedPassword = localStorage.getItem('rememberedPassword')
      if (rememberedUser) {
        this.loginForm.username = rememberedUser
        this.rememberMe = true
        // 如果也保存了密码，则加载密码
        if (rememberedPassword) {
          this.loginForm.password = rememberedPassword
        }
      }
    },
    
    handleRememberMe() {
      if (this.rememberMe) {
        // 保存用户名和密码
        localStorage.setItem('rememberedUser', this.loginForm.username)
        localStorage.setItem('rememberedPassword', this.loginForm.password)
      } else {
        // 清除保存的用户名和密码
        localStorage.removeItem('rememberedUser')
        localStorage.removeItem('rememberedPassword')
      }
    },
    refreshCaptcha() {
      // 模拟刷新验证码
      this.captchaImage = `data:image/svg+xml;base64,${btoa(`
        <svg width="120" height="40" xmlns="http://www.w3.org/2000/svg">
          <rect width="120" height="40" fill="#f0f0f0"/>
          <text x="60" y="25" text-anchor="middle" font-family="Arial" font-size="16" fill="#333">
            ${Math.random().toString(36).substr(2, 4).toUpperCase()}
          </text>
        </svg>
      `)}`
    }
  }
}
</script>

<style lang="scss" scoped>
.login-container {
  width: 100%;
  height: 100vh;
  overflow: hidden;
  position: relative;
}

.login-background {
  width: 100%;
  height: 100%;
  background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
  
  &::before {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    bottom: 0;
    background: url('data:image/svg+xml,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><pattern id="grain" width="100" height="100" patternUnits="userSpaceOnUse"><circle cx="25" cy="25" r="1" fill="rgba(255,255,255,0.1)"/><circle cx="75" cy="75" r="1" fill="rgba(255,255,255,0.1)"/><circle cx="50" cy="10" r="0.5" fill="rgba(255,255,255,0.1)"/><circle cx="10" cy="60" r="0.5" fill="rgba(255,255,255,0.1)"/><circle cx="90" cy="40" r="0.5" fill="rgba(255,255,255,0.1)"/></pattern></defs><rect width="100" height="100" fill="url(%23grain)"/></svg>');
    opacity: 0.3;
  }
}

.login-form-wrapper {
  width: 100%;
  max-width: 400px;
  padding: 20px;
  z-index: 1;
}

.login-form {
  background: rgba(255, 255, 255, 0.95);
  border-radius: 12px;
  padding: 40px 30px;
  box-shadow: 0 20px 40px rgba(0, 0, 0, 0.1);
  backdrop-filter: blur(10px);
  border: 1px solid rgba(255, 255, 255, 0.2);
}

.login-header {
  text-align: center;
  margin-bottom: 30px;
  
  .logo {
    margin-bottom: 20px;
    
    img {
      width: 60px;
      height: 60px;
      border-radius: 50%;
      box-shadow: 0 4px 12px rgba(0, 0, 0, 0.15);
    }
  }
  
  .title {
    font-size: 24px;
    font-weight: 600;
    color: #333;
    margin: 0 0 8px 0;
    background: linear-gradient(135deg, #07816A, #667eea);
    -webkit-background-clip: text;
    -webkit-text-fill-color: transparent;
    background-clip: text;
  }
  
  .subtitle {
    font-size: 14px;
    color: #666;
    margin: 0;
  }
}

.login-form-content {
  .el-form-item {
    margin-bottom: 20px;
    
    &:last-child {
      margin-bottom: 0;
    }
  }
  
  .el-input {
    .el-input__inner {
      height: 48px;
      border-radius: 8px;
      border: 1px solid #e0e0e0;
      font-size: 14px;
      transition: all 0.3s ease;
      
      &:focus {
        border-color: #07816A;
        box-shadow: 0 0 0 2px rgba(7, 129, 106, 0.1);
      }
    }
  }
  
  .captcha-wrapper {
    display: flex;
    align-items: center;
    gap: 10px;
    
    .captcha-image {
      width: 35%;
      height: 48px;
      border: 1px solid #e0e0e0;
      border-radius: 8px;
      overflow: hidden;
      cursor: pointer;
      transition: all 0.3s ease;
      
      &:hover {
        border-color: #07816A;
      }
      
      img {
        width: 100%;
        height: 100%;
        object-fit: cover;
      }
    }
  }
  
  .login-options {
    display: flex;
    justify-content: space-between;
    align-items: center;
    margin-bottom: 20px;
    
    .el-checkbox {
      .el-checkbox__label {
        font-size: 14px;
        color: #666;
      }
    }
    
    .el-link {
      font-size: 14px;
    }
  }
  
  .login-button {
    width: 100%;
    height: 48px;
    border-radius: 8px;
    font-size: 16px;
    font-weight: 500;
    background: linear-gradient(135deg, #07816A, #066b5a);
    border: none;
    transition: all 0.3s ease;
    
    &:hover {
      background: linear-gradient(135deg, #066b5a, #055a4c);
      transform: translateY(-1px);
      box-shadow: 0 8px 20px rgba(7, 129, 106, 0.3);
    }
    
    &:active {
      transform: translateY(0);
    }
  }
}

.login-footer {
  margin-top: 30px;
  text-align: center;
  
  .copyright {
    font-size: 12px;
    color: #999;
    margin: 0;
  }
}

// 响应式设计
@media (max-width: 768px) {
  .login-form-wrapper {
    padding: 15px;
  }
  
  .login-form {
    padding: 30px 20px;
  }
  
  .login-header {
    .title {
      font-size: 20px;
    }
  }
}

// 动画效果
.login-form {
  animation: slideInUp 0.6s ease-out;
}

@keyframes slideInUp {
  from {
    opacity: 0;
    transform: translateY(30px);
  }
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

// Element UI 样式覆盖
.login-form-content {
  .el-form-item__error {
    font-size: 12px;
    color: #f56c6c;
  }
  
  .el-input__prefix {
    color: #999;
  }
  
  .el-checkbox__input.is-checked .el-checkbox__inner {
    background-color: #07816A;
    border-color: #07816A;
  }
  
  .el-checkbox__input.is-checked + .el-checkbox__label {
    color: #07816A;
  }
}
</style>
