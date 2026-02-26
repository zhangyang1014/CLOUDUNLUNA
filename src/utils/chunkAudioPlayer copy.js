import { getChunkInfo, downloadChunk } from '@/pages/CallManagement/CallDetails/lib'

/**
 * 分片音频播放器 - 使用 Web Audio API 实现流式播放
 * 第一片加载完即开始播放，后续分片无缝追加
 */
export class ChunkAudioPlayer {
  constructor(callId, options = {}) {
    this.callId = callId
    this.options = {
      onLoading: options.onLoading || (() => {}),
      onPlaying: options.onPlaying || (() => {}),
      onPaused: options.onPaused || (() => {}),
      onEnded: options.onEnded || (() => {}),
      onError: options.onError || (() => {}),
      onBuffering: options.onBuffering || (() => {}),
      onProgress: options.onProgress || (() => {}),
      ...options
    }
    
    // Web Audio API
    this.audioContext = null
    this.audioElement = null // 用于显示控制条
    this.gainNode = null
    this.sourceNodes = [] // 存储所有播放的音频源节点
    
    // 播放状态
    this.isDestroyed = false
    this.isPlaying = false
    this.isPaused = false
    this.startTime = 0 // 开始播放的时间戳
    this.pauseTime = 0 // 暂停时的时间点
    this.playedDuration = 0 // 已播放的总时长
    
    // 分片信息
    this.chunkInfo = null
    this.totalChunks = 0
    this.chunkBuffers = new Map() // 已解码的分片 { chunkIndex: AudioBuffer }
    this.chunkDurations = new Map() // 分片时长 { chunkIndex: duration }
    this.totalDuration = 0 // 总时长（动态计算）
    
    // 加载状态
    this.loadedChunks = new Set() // 已加载的分片索引
    this.loadingChunks = new Set() // 正在加载的分片索引
    this.preloadedBlobs = new Map() // 预加载的blob { chunkIndex: Blob }
    
    // 播放队列
    this.nextPlayTime = 0 // 下一个分片应该开始播放的时间
    this.scheduledChunks = new Set() // 已调度的分片索引
    this.currentPlayingChunkIndex = -1 // 当前正在播放的分片索引
    this.isScheduling = false // 防止重复调度
    this.playedChunks = [] // 记录所有已播放的分片索引（用于调试）
  }

  /**
   * 初始化播放器
   */
  async init() {
    try {
      // 获取分片信息
      this.chunkInfo = await getChunkInfo(this.callId)
      this.totalChunks = this.chunkInfo.totalChunks || 1
      
      console.log(`[ChunkAudioPlayer] 分片信息: totalChunks=${this.totalChunks}, chunkInfo=`, this.chunkInfo)
      
      if (this.totalChunks === 0) {
        throw new Error('没有可播放的分片')
      }

      // 验证：如果 totalChunks = 7，那么应该播放索引 0-6
      console.log(`[ChunkAudioPlayer] 应该播放的分片索引: 0 到 ${this.totalChunks - 1} (共 ${this.totalChunks} 个分片)`)

      // 创建 AudioContext
      this.audioContext = new (window.AudioContext || window.webkitAudioContext)()
      
      // 创建 GainNode 用于音量控制
      this.gainNode = this.audioContext.createGain()
      this.gainNode.connect(this.audioContext.destination)
      
      // 创建 audio 元素用于显示控制条（隐藏，仅用于兼容）
      this.audioElement = document.createElement('audio')
      this.audioElement.controls = true
      this.audioElement.style.width = '200px'
      this.audioElement.style.display = 'block'
      this.audioElement.setAttribute('playsinline', 'true')
      
      // 监听 audio 元素的事件（用于控制）
      this.audioElement.addEventListener('play', () => {
        if (!this.isDestroyed && this.isPaused) {
          this.resume()
        }
      })
      
      this.audioElement.addEventListener('pause', () => {
        if (!this.isDestroyed && this.isPlaying) {
          this.pause()
        }
      })
      
      this.audioElement.addEventListener('timeupdate', () => {
        if (!this.isDestroyed && this.isPlaying) {
          const currentTime = this.getCurrentTime()
          this.options.onProgress(currentTime, this.totalDuration)
        }
      })

      // 加载第一片并开始播放
      await this.startStreaming()
      
      return this.audioElement
    } catch (error) {
      console.error('初始化播放器失败:', error)
      this.options.onError(error)
      throw error
    }
  }

  /**
   * 开始流式播放
   */
  async startStreaming() {
    this.options.onLoading(true)
    
    try {
      // 加载第一片
      await this.loadAndDecodeChunk(0)
      
      // 立即开始播放第一片
      await this.playChunk(0)
      
      // 预加载下一个分片（顺序执行）
      if (this.totalChunks > 1) {
        this.preloadNextChunk(1)
      }
      
      this.options.onLoading(false)
      this.options.onPlaying()
      this.isPlaying = true
      
      // 启动进度更新
      this.startProgressUpdate()
    } catch (error) {
      this.options.onLoading(false)
      throw error
    }
  }

  /**
   * 加载并解码分片
   */
  async loadAndDecodeChunk(chunkIndex) {
    if (this.isDestroyed || chunkIndex >= this.totalChunks) {
      return
    }

    // 如果已经加载，直接返回
    if (this.chunkBuffers.has(chunkIndex)) {
      console.log(`[ChunkAudioPlayer] 分片 ${chunkIndex} 已加载，跳过重复加载`)
      return
    }

    // 如果正在加载，等待加载完成
    if (this.loadingChunks.has(chunkIndex)) {
      console.log(`[ChunkAudioPlayer] 分片 ${chunkIndex} 正在加载中，等待完成...`)
      while (this.loadingChunks.has(chunkIndex) && !this.isDestroyed) {
        await new Promise(resolve => setTimeout(resolve, 50))
      }
      // 等待完成后，如果已加载则返回
      if (this.chunkBuffers.has(chunkIndex)) {
        console.log(`[ChunkAudioPlayer] 分片 ${chunkIndex} 等待加载完成，已加载`)
        return
      }
      // 如果等待后仍未加载，可能是加载失败，继续尝试加载
      console.log(`[ChunkAudioPlayer] 分片 ${chunkIndex} 等待后仍未加载，继续加载...`)
    }

    // 立即标记为正在加载，防止重复请求（必须在检查之后）
    this.loadingChunks.add(chunkIndex)
    this.options.onBuffering(true)
    
    console.log(`[ChunkAudioPlayer] 开始加载分片 ${chunkIndex} (已标记为加载中)`)

    try {
      let blob
      
      // 优先使用预加载的blob
      if (this.preloadedBlobs.has(chunkIndex)) {
        blob = this.preloadedBlobs.get(chunkIndex)
        this.preloadedBlobs.delete(chunkIndex)
        console.log(`[ChunkAudioPlayer] 使用预加载的分片 ${chunkIndex}`)
      } else {
        // 下载分片
        console.log(`[ChunkAudioPlayer] 下载分片 ${chunkIndex} (callId: ${this.callId})`)
        blob = await downloadChunk(this.callId, chunkIndex)
        console.log(`[ChunkAudioPlayer] 分片 ${chunkIndex} 下载完成，大小: ${blob.size} bytes`)
      }

      if (!blob || blob.size === 0) {
        throw new Error(`分片 ${chunkIndex} 无效`)
      }

      // 解码音频
      const arrayBuffer = await blob.arrayBuffer()
      const audioBuffer = await this.audioContext.decodeAudioData(arrayBuffer)
      
      // 验证分片内容（检查前几个采样点，确保不是重复的分片）
      const sampleRate = audioBuffer.sampleRate
      const channelData = audioBuffer.getChannelData(0)
      const firstSample = channelData.length > 0 ? channelData[0] : 0
      const lastSample = channelData.length > 0 ? channelData[channelData.length - 1] : 0
      
      console.log(`[ChunkAudioPlayer] ✓ 分片 ${chunkIndex} 解码完成，时长: ${audioBuffer.duration.toFixed(2)}s, 采样率: ${sampleRate}, 采样点数: ${channelData.length}, 首采样: ${firstSample.toFixed(6)}, 末采样: ${lastSample.toFixed(6)}`)
      
      // 存储分片（确保使用正确的索引）
      this.chunkBuffers.set(chunkIndex, audioBuffer)
      this.chunkDurations.set(chunkIndex, audioBuffer.duration)
      this.loadedChunks.add(chunkIndex)
      
      // 更新总时长
      this.updateTotalDuration()
      
      // 验证存储是否正确
      const storedBuffer = this.chunkBuffers.get(chunkIndex)
      if (storedBuffer !== audioBuffer) {
        console.error(`[ChunkAudioPlayer] ⚠️ 警告：分片 ${chunkIndex} 存储验证失败！`)
      } else {
        console.log(`[ChunkAudioPlayer] ✓ 分片 ${chunkIndex} 存储验证通过`)
      }
      
      // 注意：分片的播放调度由 scheduleNextChunk 统一管理，确保顺序执行
    } catch (error) {
      console.error(`[ChunkAudioPlayer] ✗ 加载分片 ${chunkIndex} 失败:`, error)
      throw error
    } finally {
      this.loadingChunks.delete(chunkIndex)
      if (this.loadingChunks.size === 0) {
        this.options.onBuffering(false)
      }
    }
  }

  /**
   * 播放指定分片
   */
  async playChunk(chunkIndex) {
    if (this.isDestroyed || !this.chunkBuffers.has(chunkIndex)) {
      console.error(`[ChunkAudioPlayer] ✗ 无法播放分片 ${chunkIndex}：分片未加载`)
      return false
    }

    const audioBuffer = this.chunkBuffers.get(chunkIndex)
    
    // 验证获取的buffer是否正确
    if (!audioBuffer) {
      console.error(`[ChunkAudioPlayer] ✗ 分片 ${chunkIndex} 的buffer为空`)
      return false
    }
    
    // 验证buffer内容（检查前几个采样点）
    const channelData = audioBuffer.getChannelData(0)
    const firstSample = channelData.length > 0 ? channelData[0] : 0
    console.log(`[ChunkAudioPlayer] 准备播放分片 ${chunkIndex}，时长: ${audioBuffer.duration.toFixed(2)}s, 采样点数: ${channelData.length}, 首采样: ${firstSample.toFixed(6)}`)
    
    const source = this.audioContext.createBufferSource()
    source.buffer = audioBuffer
    source.connect(this.gainNode)
    
    // 计算播放时间 - 确保无缝连接
    let startTime
    if (chunkIndex === 0) {
      // 第一片立即播放
      startTime = this.audioContext.currentTime
      this.startTime = startTime
      this.nextPlayTime = startTime + audioBuffer.duration
    } else {
      // 后续分片在上一个分片结束后立即播放（无缝连接）
      // 使用 audioContext.currentTime 作为基准，加上已播放时长
      const currentContextTime = this.audioContext.currentTime
      const elapsed = currentContextTime - this.startTime
      startTime = currentContextTime
      // 确保无缝连接：如果计算出的时间已经过去，立即播放
      if (startTime < this.nextPlayTime) {
        startTime = this.nextPlayTime
      }
      this.nextPlayTime = startTime + audioBuffer.duration
    }
    
    // 调度播放
    source.start(startTime)
    
    // 监听播放结束
    source.onended = () => {
      if (!this.isDestroyed) {
        this.scheduledChunks.delete(chunkIndex)
        // 更新已播放时长
        this.playedDuration += audioBuffer.duration
        
        console.log(`[ChunkAudioPlayer] 分片 ${chunkIndex} 播放结束，当前播放索引: ${this.currentPlayingChunkIndex}`)
        
        // 更新当前播放索引（在播放结束时更新）
        const oldIndex = this.currentPlayingChunkIndex
        this.currentPlayingChunkIndex = chunkIndex
        
        // 记录已播放的分片
        if (!this.playedChunks.includes(chunkIndex)) {
          this.playedChunks.push(chunkIndex)
        }
        
        console.log(`[ChunkAudioPlayer] 分片 ${chunkIndex} 播放结束，索引更新: ${oldIndex} → ${this.currentPlayingChunkIndex}, totalChunks=${this.totalChunks}`)
        console.log(`[ChunkAudioPlayer] 已播放的分片列表: [${this.playedChunks.sort((a, b) => a - b).join(', ')}] (共 ${this.playedChunks.length} 个)`)
        
        // 检查是否还有下一个分片
        const nextIndex = chunkIndex + 1
        if (nextIndex >= this.totalChunks) {
          // 这是最后一个分片
          console.log(`[ChunkAudioPlayer] 最后一个分片 ${chunkIndex} 播放完成 (nextIndex=${nextIndex} >= totalChunks=${this.totalChunks})`)
          console.log(`[ChunkAudioPlayer] 最终播放统计: 应该播放 0-${this.totalChunks - 1} (共 ${this.totalChunks} 个)，实际播放了 [${this.playedChunks.sort((a, b) => a - b).join(', ')}] (共 ${this.playedChunks.length} 个)`)
          this.handleAllChunksEnded()
        } else {
          // 还有下一个分片，继续调度
          console.log(`[ChunkAudioPlayer] 分片 ${chunkIndex} 播放完成，还有下一个分片 ${nextIndex}，继续调度`)
          this.scheduleNextChunk()
        }
      }
    }
    
    this.sourceNodes.push(source)
    this.scheduledChunks.add(chunkIndex)
    
    // 更新当前播放索引（在开始播放时更新）
    if (chunkIndex === 0) {
      this.currentPlayingChunkIndex = 0
    } else {
      // 确保索引正确
      if (this.currentPlayingChunkIndex !== chunkIndex - 1) {
        console.warn(`[ChunkAudioPlayer] ⚠️ 索引不一致：当前播放索引=${this.currentPlayingChunkIndex}, 但正在播放分片 ${chunkIndex}`)
      }
      // 不在这里更新，等播放结束时再更新
    }
    
    console.log(`[ChunkAudioPlayer] ✓ 分片 ${chunkIndex} 已调度播放，开始时间: ${startTime.toFixed(2)}, 当前播放索引: ${this.currentPlayingChunkIndex}, buffer时长: ${audioBuffer.duration.toFixed(2)}s`)

      return true
  }

  /**
   * 调度下一个分片播放
   */
  async scheduleNextChunk() {
    // 防止重复调度
    if (this.isScheduling) {
      console.log(`[ChunkAudioPlayer] 正在调度中，跳过重复调用`)
      return
    }

    // 使用当前播放索引 + 1 作为下一个分片索引
    const nextIndex = this.currentPlayingChunkIndex + 1
    
    console.log(`[ChunkAudioPlayer] 调度下一个分片: 当前播放=${this.currentPlayingChunkIndex}, 下一个=${nextIndex}, 总数=${this.totalChunks}`)
    
    if (nextIndex >= this.totalChunks) {
      console.log(`[ChunkAudioPlayer] 所有分片已播放完成 (nextIndex=${nextIndex} >= totalChunks=${this.totalChunks})`)
      return
    }

    if (nextIndex < 0) {
      console.error(`[ChunkAudioPlayer] 错误：下一个分片索引无效 (nextIndex=${nextIndex})`)
      return
          }

    // 检查是否已经在加载或已调度
    if (this.loadingChunks.has(nextIndex) || this.scheduledChunks.has(nextIndex)) {
      console.log(`[ChunkAudioPlayer] 分片 ${nextIndex} 已在加载或已调度，跳过`)
      return
    }

    this.isScheduling = true
    
    try {
      // 如果下一个分片已加载，立即播放
      if (this.chunkBuffers.has(nextIndex)) {
        console.log(`[ChunkAudioPlayer] 分片 ${nextIndex} 已加载，立即播放`)
        await this.playChunk(nextIndex)
        // 预加载下一个分片（如果还有）
        if (nextIndex + 1 < this.totalChunks) {
          this.preloadNextChunk(nextIndex + 1)
        }
    } else {
        // 如果还没加载，立即加载（顺序执行）
        console.log(`[ChunkAudioPlayer] 分片 ${nextIndex} 未加载，开始加载...`)
        await this.loadAndDecodeChunk(nextIndex)
        if (!this.isDestroyed && this.isPlaying) {
          await this.playChunk(nextIndex)
          // 预加载下一个分片（如果还有）
          if (nextIndex + 1 < this.totalChunks) {
            this.preloadNextChunk(nextIndex + 1)
          }
        }
      }
    } catch (err) {
      console.error(`[ChunkAudioPlayer] 加载分片 ${nextIndex} 失败:`, err)
      this.options.onError(err)
    } finally {
      this.isScheduling = false
    }
  }

  /**
   * 获取当前播放的分片索引
   */
  getCurrentChunkIndex() {
    // 使用专门的变量跟踪当前播放的分片索引
    return this.currentPlayingChunkIndex
  }

  /**
   * 预加载下一个分片（只预加载一个，顺序执行）
   */
  async preloadNextChunk(chunkIndex) {
    if (this.isDestroyed || chunkIndex >= this.totalChunks) {
      return
    }

    // 如果已经加载、正在加载或已预加载，跳过
    if (this.chunkBuffers.has(chunkIndex)) {
      console.log(`[ChunkAudioPlayer] 分片 ${chunkIndex} 已加载，跳过预加载`)
      return
    }
    
    if (this.loadingChunks.has(chunkIndex)) {
      console.log(`[ChunkAudioPlayer] 分片 ${chunkIndex} 正在加载中，跳过预加载`)
      return
    }
    
    if (this.preloadedBlobs.has(chunkIndex)) {
      console.log(`[ChunkAudioPlayer] 分片 ${chunkIndex} 已预加载，跳过重复预加载`)
      return
    }

    // 立即标记为正在加载，防止重复请求
    this.loadingChunks.add(chunkIndex)
    console.log(`[ChunkAudioPlayer] 开始预加载分片 ${chunkIndex}`)
    
    try {
      const blob = await downloadChunk(this.callId, chunkIndex)
      console.log(`[ChunkAudioPlayer] 分片 ${chunkIndex} 下载完成，大小: ${blob.size} bytes`)
      
      if (!this.isDestroyed && blob && blob.size > 0) {
        // 检查是否在下载期间已经被加载（避免重复）
        if (!this.chunkBuffers.has(chunkIndex)) {
          this.preloadedBlobs.set(chunkIndex, blob)
          console.log(`[ChunkAudioPlayer] ✓ 分片 ${chunkIndex} 预加载完成并缓存 (${blob.size} bytes)`)
        } else {
          console.log(`[ChunkAudioPlayer] 分片 ${chunkIndex} 在预加载期间已被加载，丢弃预加载的blob`)
        }
      }
    } catch (error) {
      console.error(`[ChunkAudioPlayer] ✗ 预加载分片 ${chunkIndex} 失败:`, error)
    } finally {
      // 移除加载标记
      this.loadingChunks.delete(chunkIndex)
    }
  }
  
  /**
   * 更新总时长
   */
  updateTotalDuration() {
    let total = 0
    for (let i = 0; i < this.totalChunks; i++) {
      if (this.chunkDurations.has(i)) {
        total += this.chunkDurations.get(i)
      } else {
        // 如果分片还没加载，使用第一个分片的时长估算
        if (this.chunkDurations.has(0)) {
          total += this.chunkDurations.get(0)
        }
      }
    }
    this.totalDuration = total
    // 注意：audioElement.duration 是只读属性，不能设置
  }

  /**
   * 获取当前播放时间
   */
  getCurrentTime() {
    if (!this.isPlaying || this.isPaused) {
      return this.pauseTime
    }
    
    if (this.startTime === 0) {
      return 0
    }
    
    const elapsed = this.audioContext.currentTime - this.startTime
    return this.playedDuration + elapsed
  }

  /**
   * 启动进度更新
   */
  startProgressUpdate() {
    const updateProgress = () => {
    if (this.isDestroyed) {
      return
    }
    
      if (this.isPlaying) {
        const currentTime = this.getCurrentTime()
        this.options.onProgress(currentTime, this.totalDuration)
        
        // 注意：audioElement.currentTime 是只读属性，不能设置
        // 进度通过 onProgress 回调传递给外部组件
      }
      
      requestAnimationFrame(updateProgress)
    }
    
    updateProgress()
  }

  /**
   * 处理所有分片播放完成
   */
  handleAllChunksEnded() {
    this.isPlaying = false
    this.options.onEnded()
    this.cleanup()
  }

  /**
   * 播放
   */
  play() {
    if (this.isDestroyed) {
      return Promise.reject(new Error('播放器已销毁'))
    }
    
    if (this.isPaused) {
      this.resume()
    } else if (!this.isPlaying) {
      this.startStreaming()
    }
    
    return Promise.resolve()
  }

  /**
   * 暂停
   */
  pause() {
    if (this.isDestroyed || !this.isPlaying) {
      return
    }
    
    this.isPaused = true
    this.isPlaying = false
    this.pauseTime = this.getCurrentTime()
    this.playedDuration = this.pauseTime
    
    // 暂停所有音频源
    this.sourceNodes.forEach(source => {
      try {
        source.stop()
      } catch (e) {
        // 忽略已停止的源
      }
    })
    this.sourceNodes = []
    this.scheduledChunks.clear()
    
    this.options.onPaused()
  }

  /**
   * 恢复播放
   */
  resume() {
    if (this.isDestroyed || !this.isPaused) {
      return
    }
    
    this.isPaused = false
    this.isPlaying = true
    this.startTime = this.audioContext.currentTime - this.pauseTime
    
    // 从当前分片继续播放
    const currentChunkIndex = Math.floor(this.pauseTime / (this.chunkDurations.get(0) || 1))
    this.nextPlayTime = this.pauseTime
    
    // 重新调度后续分片
    for (let i = currentChunkIndex; i < this.totalChunks; i++) {
      if (this.chunkBuffers.has(i)) {
        this.playChunk(i)
      } else {
        this.loadAndDecodeChunk(i).then(() => {
          if (!this.isDestroyed && this.isPlaying) {
            this.playChunk(i)
          }
        })
        break
      }
    }
    
    this.options.onPlaying()
  }

  /**
   * 停止并清理
   */
  cleanup() {
    this.isDestroyed = true
    this.isPlaying = false
    this.isPaused = false
    
    // 停止所有音频源
    this.sourceNodes.forEach(source => {
      try {
        source.stop()
      } catch (e) {
        // 忽略已停止的源
      }
    })
    this.sourceNodes = []
    
    // 关闭 AudioContext
    if (this.audioContext && this.audioContext.state !== 'closed') {
      this.audioContext.close()
    }
    
    // 清理缓存
    this.chunkBuffers.clear()
    this.chunkDurations.clear()
    this.preloadedBlobs.clear()
    this.loadedChunks.clear()
    this.loadingChunks.clear()
    this.scheduledChunks.clear()
  }

  /**
   * 销毁播放器
   */
  destroy() {
    this.cleanup()
    if (this.audioElement && this.audioElement.parentNode) {
      this.audioElement.parentNode.removeChild(this.audioElement)
    }
    this.audioElement = null
  }
}
