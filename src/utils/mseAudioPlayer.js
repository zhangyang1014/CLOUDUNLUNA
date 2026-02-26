import envConfig from '@/config/env'

/**
 * MSE音频播放器 - 使用MediaSource Extensions实现流式播放
 * 通过WebSocket接收音频数据，使用MSE进行播放
 */
export class MSEAudioPlayer {
  constructor(audioId, options = {}) {
    this.audioId = audioId
    this.startTime = options.startTime || null
    this.endTime = options.endTime || null
    this.options = {
      onLoading: options.onLoading || (() => {}),
      onPlaying: options.onPlaying || (() => {}),
      onPaused: options.onPaused || (() => {}),
      onEnded: options.onEnded || (() => {}),
      onError: options.onError || (() => {}),
      onBuffering: options.onBuffering || (() => {}),
      onProgress: options.onProgress || (() => {}),
      wsUrl: options.wsUrl || this.getWebSocketUrl(),
      ...options
    }
    
    // 播放状态
    this.isDestroyed = false
    this.isPlaying = false
    this.isPaused = false
    this.currentTime = 0
    this.totalDuration = 0
    this.hasError = false // 标记是否已发生错误，避免重复提示
    
    // MediaSource相关
    this.mediaSource = null
    this.sourceBuffer = null
    this.audioElement = null
    this.audioUrl = null
    
    // WebSocket相关
    this.websocket = null
    this.audioQueue = []
    this.isAppending = false
    
    // 进度更新
    this.progressTimer = null
    
    // 保存事件处理函数引用，用于移除监听器
    this.boundHandleTimeUpdate = this.handleTimeUpdate.bind(this)
    this.boundHandleLoadedMetadata = this.handleLoadedMetadata.bind(this)
    this.boundHandleEnded = this.handleEnded.bind(this)
    this.boundHandleWaiting = this.handleWaiting.bind(this)
    this.boundHandlePlaying = this.handlePlaying.bind(this)
    this.boundHandlePause = this.handlePause.bind(this)
    this.boundHandleError = this.handleError.bind(this)
    this.boundAppendToSourceBuffer = this.appendToSourceBuffer.bind(this)
    
    // 常见的MSE支持的音频格式
    this.commonMimeTypes = [
      'audio/mp4; codecs="mp4a.40.2"',  // AAC in MP4 (最常用)
      'audio/mp4; codecs="mp4a.40.5"',  // AAC-LC
      'audio/webm; codecs="opus"',      // Opus in WebM
      'audio/webm; codecs="vorbis"',    // Vorbis in WebM
    ]
  }
  
  /**
   * 获取WebSocket URL
   */
  getWebSocketUrl() {
    // 从环境配置中获取API地址，转换为WebSocket地址
    const apiUrl = 'http://10.24.24.89:8086/api/'
    // 将 http:// 转换为 ws://，https:// 转换为 wss://
    const wsUrl = apiUrl
      .replace(/^http:/, 'ws:')
      .replace(/^https:/, 'wss:')
      .replace(/\/api\/?$/, '/api/ws')
    return `${wsUrl}/mse-audio`
  }
  
  /**
   * 规范化MIME类型
   */
  normalizeMimeType(mimeType) {
    if (mimeType === 'audio/mp4' || mimeType.startsWith('audio/mp4;')) {
      if (!mimeType.includes('codecs=')) {
        const candidates = [
          'audio/mp4; codecs="mp4a.40.2"',
          'audio/mp4; codecs="mp4a.40.5"',
          'audio/mp4; codecs=mp4a.40.2',
        ]
        
        for (const candidate of candidates) {
          if (MediaSource.isTypeSupported(candidate)) {
            console.log(`MIME类型已规范化: ${mimeType} -> ${candidate}`)
            return candidate
          }
        }
      }
    }
    return mimeType
  }
  
  /**
   * 获取所有支持的MP4格式
   */
  getSupportedMp4Formats() {
    const formats = []
    const candidates = [
      'audio/mp4; codecs="mp4a.40.2"',
      'audio/mp4; codecs="mp4a.40.5"',
      'audio/mp4; codecs=mp4a.40.2',
      'audio/mp4; codecs=mp4a.40.5',
    ]
    
    candidates.forEach(format => {
      if (MediaSource.isTypeSupported(format)) {
        formats.push(format)
      }
    })
    
    return formats
  }
  
  /**
   * 初始化播放器
   */
  async init() {
    try {
      // 创建audio元素
      this.audioElement = document.createElement('audio')
      this.audioElement.controls = true // 使用原生controls
      this.audioElement.preload = 'auto'
      this.audioElement.style.width = '100%'
      
      // 监听音频事件（使用保存的绑定函数）
      this.audioElement.addEventListener('timeupdate', this.boundHandleTimeUpdate)
      this.audioElement.addEventListener('loadedmetadata', this.boundHandleLoadedMetadata)
      this.audioElement.addEventListener('ended', this.boundHandleEnded)
      this.audioElement.addEventListener('waiting', this.boundHandleWaiting)
      this.audioElement.addEventListener('playing', this.boundHandlePlaying)
      this.audioElement.addEventListener('pause', this.boundHandlePause)
      this.audioElement.addEventListener('error', this.boundHandleError)
      
      // 初始化MediaSource
      this.mediaSource = new MediaSource()
      this.audioUrl = URL.createObjectURL(this.mediaSource)
      this.audioElement.src = this.audioUrl
      
      // 连接WebSocket
      await this.connectWebSocket()
      
      console.log('[MSEAudioPlayer] 初始化完成')
    } catch (error) {
      console.error('[MSEAudioPlayer] 初始化失败:', error)
      this.options.onError(error)
      throw error
    }
  }
  
  /**
   * 连接WebSocket
   */
  connectWebSocket() {
    return new Promise((resolve, reject) => {
      try {
        this.websocket = new WebSocket(this.options.wsUrl)
        
        this.websocket.onopen = () => {
          console.log('[MSEAudioPlayer] WebSocket连接已建立')
          // 构建请求消息，格式：requestAudio:callId:startTime:endTime
          const startTime = this.startTime || ''
          const endTime = this.endTime || ''
          const message = `requestAudio:${this.audioId}&${startTime}&${endTime}`
          this.websocket.send(message)
          resolve()
        }
        
        this.websocket.onmessage = async (event) => {
          await this.handleWebSocketMessage(event)
        }
        
        this.websocket.onerror = (error) => {
          console.error('[MSEAudioPlayer] WebSocket错误:', error)
          if (!this.hasError) {
            this.hasError = true
            this.options.onError(new Error('WebSocket连接错误'))
          }
          reject(error)
        }
        
        this.websocket.onclose = () => {
          console.log('[MSEAudioPlayer] WebSocket连接关闭')
        }
      } catch (error) {
        console.error('[MSEAudioPlayer] 创建WebSocket失败:', error)
        if (!this.hasError) {
          this.hasError = true
          this.options.onError(new Error('WebSocket连接错误'))
        }
        reject(error)
      }
    })
  }
  
  /**
   * 处理WebSocket消息
   */
  async handleWebSocketMessage(event) {
    if (typeof event.data === 'string') {
      const message = event.data
      
      if (message.startsWith('MSE_INIT:')) {
        const mimeType = message.split(':')[1]
        console.log('[MSEAudioPlayer] 收到服务器MIME类型:', mimeType)
        this.initializeMediaSource(mimeType)
      } else if (message.startsWith('PROGRESS:')) {
        const progress = message.split(':')[1]
        console.log('[MSEAudioPlayer] 进度:', progress + '%')
      } else if (message === 'MSE_END') {
        console.log('[MSEAudioPlayer] 音频传输完成')
        if (this.mediaSource && this.mediaSource.readyState === 'open') {
          this.mediaSource.endOfStream()
        }
      }
    } else {
      // 处理二进制数据
      const arrayBuffer = await event.data.arrayBuffer()
      this.audioQueue.push(arrayBuffer)
      this.appendToSourceBuffer()
    }
  }
  
  /**
   * 初始化MediaSource
   */
  initializeMediaSource(mimeType) {
    const normalizedMimeType = this.normalizeMimeType(mimeType)
    
    if (this.mediaSource.readyState === 'open') {
      this.createSourceBuffer(normalizedMimeType, mimeType)
    } else {
      this.mediaSource.addEventListener('sourceopen', () => {
        this.createSourceBuffer(normalizedMimeType, mimeType)
      }, { once: true })
    }
  }
  
  /**
   * 创建SourceBuffer
   */
  createSourceBuffer(mimeType, originalMimeType) {
    // 检查格式是否支持
    if (!MediaSource.isTypeSupported(mimeType)) {
      console.warn(`[MSEAudioPlayer] 格式不支持: ${mimeType}，尝试其他格式...`)
      
      if (mimeType.includes('audio/mp4')) {
        const supportedFormats = this.getSupportedMp4Formats()
        if (supportedFormats.length > 0) {
          console.log('[MSEAudioPlayer] 尝试使用支持的格式:', supportedFormats[0])
          mimeType = supportedFormats[0]
        } else {
          if (!this.hasError) {
            this.hasError = true
            const error = new Error(`浏览器不支持音频格式 ${originalMimeType}`)
            this.options.onError(error)
          }
          return
        }
      } else {
        if (!this.hasError) {
          this.hasError = true
          const error = new Error(`浏览器不支持音频格式 ${mimeType}`)
          this.options.onError(error)
        }
        return
      }
    }
    
    try {
      this.sourceBuffer = this.mediaSource.addSourceBuffer(mimeType)
      this.sourceBuffer.mode = 'segments'
      
      // 使用保存的绑定函数
      this.sourceBuffer.addEventListener('updateend', () => {
        this.isAppending = false
        this.boundAppendToSourceBuffer()
      })
      
      console.log('[MSEAudioPlayer] MediaSource已初始化，MIME类型:', mimeType)
      this.options.onLoading(false)
    } catch (e) {
      console.error('[MSEAudioPlayer] 创建SourceBuffer失败:', e)
      if (!this.hasError) {
        this.hasError = true
        this.options.onError(e)
      }
    }
  }
  
  /**
   * 追加数据到SourceBuffer
   */
  appendToSourceBuffer() {
    if (!this.sourceBuffer || this.isAppending || this.audioQueue.length === 0) {
      return
    }
    
    if (this.sourceBuffer.updating) {
      return
    }
    
    this.isAppending = true
    const data = this.audioQueue.shift()
    
    try {
      this.sourceBuffer.appendBuffer(data)
    } catch (e) {
      console.error('[MSEAudioPlayer] 追加数据失败:', e)
      this.isAppending = false
    }
  }
  
  /**
   * 播放
   */
  async play() {
    if (!this.audioElement) {
      throw new Error('播放器未初始化')
    }
    
    try {
      await this.audioElement.play()
      this.isPlaying = true
      this.isPaused = false
      this.options.onPlaying()
      this.startProgressTimer()
    } catch (error) {
      console.error('[MSEAudioPlayer] 播放失败:', error)
      if (!this.hasError) {
        this.hasError = true
        this.options.onError(error)
      }
      throw error
    }
  }
  
  /**
   * 暂停
   */
  pause() {
    if (this.audioElement) {
      this.audioElement.pause()
      this.isPlaying = false
      this.isPaused = true
      this.options.onPaused()
      this.stopProgressTimer()
    }
  }
  
  /**
   * 跳转到指定时间
   */
  async seekTo(time) {
    if (!this.audioElement) {
      return
    }
    
    try {
      this.audioElement.currentTime = time
      this.currentTime = time
    } catch (error) {
      console.error('[MSEAudioPlayer] 跳转失败:', error)
      throw error
    }
  }
  
  /**
   * 开始进度更新定时器
   */
  startProgressTimer() {
    this.stopProgressTimer()
    this.progressTimer = setInterval(() => {
      if (this.audioElement && !this.audioElement.paused && !this.isDestroyed) {
        this.currentTime = this.audioElement.currentTime
        this.options.onProgress(this.currentTime, this.totalDuration)
      }
    }, 200) // 降低更新频率，从100ms改为200ms
  }
  
  /**
   * 停止进度更新定时器
   */
  stopProgressTimer() {
    if (this.progressTimer) {
      clearInterval(this.progressTimer)
      this.progressTimer = null
    }
  }
  
  /**
   * 处理时间更新
   */
  handleTimeUpdate() {
    if (this.audioElement && !this.isDestroyed) {
      this.currentTime = this.audioElement.currentTime
      // 使用节流，避免过于频繁的更新
      // 进度更新由定时器统一处理，这里只更新内部状态
      // this.options.onProgress(this.currentTime, this.totalDuration)
    }
  }
  
  /**
   * 处理元数据加载
   */
  handleLoadedMetadata() {
    if (this.audioElement) {
      this.totalDuration = this.audioElement.duration || 0
      console.log('[MSEAudioPlayer] 音频时长:', this.totalDuration)
    }
  }
  
  /**
   * 处理播放结束
   */
  handleEnded() {
    this.isPlaying = false
    this.isPaused = false
    this.currentTime = 0
    this.options.onEnded()
    this.stopProgressTimer()
  }
  
  /**
   * 处理缓冲等待
   */
  handleWaiting() {
    this.options.onBuffering(true)
  }
  
  /**
   * 处理开始播放
   */
  handlePlaying() {
    this.options.onBuffering(false)
    this.isPlaying = true
    this.isPaused = false
    this.options.onPlaying()
  }
  
  /**
   * 处理暂停
   */
  handlePause() {
    this.isPlaying = false
    this.isPaused = true
    this.options.onPaused()
  }
  
  /**
   * 处理错误
   */
  handleError(error) {
    console.error('[MSEAudioPlayer] 音频元素错误:', error)
    if (!this.hasError) {
      this.hasError = true
      this.options.onError(error)
    }
  }
  
  /**
   * 获取audio元素（用于挂载到DOM）
   */
  getAudioElement() {
    return this.audioElement
  }
  
  /**
   * 销毁播放器
   */
  destroy() {
    this.isDestroyed = true
    
    // 停止进度更新
    this.stopProgressTimer()
    
    // 关闭WebSocket（先移除事件监听器，避免触发错误回调）
    if (this.websocket) {
      // 移除所有事件监听器，避免关闭时触发错误
      this.websocket.onopen = null
      this.websocket.onmessage = null
      this.websocket.onerror = null
      this.websocket.onclose = null
      try {
        this.websocket.close()
      } catch (e) {
        // 忽略关闭错误
      }
      this.websocket = null
    }
    
    // 清理音频元素（先移除事件监听器）
    if (this.audioElement) {
      // 移除所有事件监听器，避免清理时触发错误
      this.audioElement.removeEventListener('timeupdate', this.boundHandleTimeUpdate)
      this.audioElement.removeEventListener('loadedmetadata', this.boundHandleLoadedMetadata)
      this.audioElement.removeEventListener('ended', this.boundHandleEnded)
      this.audioElement.removeEventListener('waiting', this.boundHandleWaiting)
      this.audioElement.removeEventListener('playing', this.boundHandlePlaying)
      this.audioElement.removeEventListener('pause', this.boundHandlePause)
      this.audioElement.removeEventListener('error', this.boundHandleError)
      
      try {
        this.audioElement.pause()
        this.audioElement.src = ''
        this.audioElement.load()
      } catch (e) {
        // 忽略清理错误
      }
      
      // 从DOM中移除
      if (this.audioElement.parentNode) {
        try {
          this.audioElement.parentNode.removeChild(this.audioElement)
        } catch (e) {
          // 忽略移除错误
        }
      }
      this.audioElement = null
    }
    
    // 清理SourceBuffer事件监听器
    if (this.sourceBuffer) {
      try {
        // 注意：由于使用了箭头函数，无法直接移除，但会在sourceBuffer置null后失效
        this.sourceBuffer = null
      } catch (e) {
        // 忽略错误
      }
    }
    
    // 清理MediaSource
    if (this.mediaSource) {
      // 移除MediaSource事件监听器
      try {
        if (this.mediaSource.readyState === 'open') {
          this.mediaSource.endOfStream()
        }
      } catch (e) {
        // 忽略错误
      }
      this.mediaSource = null
    }
    
    // 清理URL
    if (this.audioUrl) {
      try {
        URL.revokeObjectURL(this.audioUrl)
      } catch (e) {
        // 忽略错误
      }
      this.audioUrl = null
    }
    
    this.audioQueue = []
    
    console.log('[MSEAudioPlayer] 播放器已销毁')
  }
}


