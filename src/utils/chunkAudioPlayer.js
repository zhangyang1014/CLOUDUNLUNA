import { Howl } from 'howler'
import { getChunkInfo, downloadChunk } from '@/pages/CallManagement/CallDetails/lib'

/**
 * 分片音频播放器 - 使用 Howler.js 实现流式播放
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
    
    // 播放状态
    this.isDestroyed = false
    this.isPlaying = false
    this.isPaused = false
    this.currentTime = 0
    this.totalDuration = 0
    this.hasNetworkError = false // 是否已发生网络错误
    
    // 分片信息
    this.chunkInfo = null
    this.totalChunks = 0
    this.chunkUrls = new Map() // 已加载的分片 URL { chunkIndex: blobUrl }
    this.chunkDurations = new Map() // 分片时长 { chunkIndex: duration }
    this.chunkHowls = new Map() // Howl 实例 { chunkIndex: Howl }
    
    // 加载状态
    this.loadedChunks = new Set() // 已加载的分片索引
    this.loadingChunks = new Set() // 正在加载的分片索引
    
    // 播放控制
    this.currentChunkIndex = -1 // 当前正在播放的分片索引
    this.playedChunkDurations = 0 // 已播放的分片总时长
    this.seekTargetTime = null // 目标跳转时间
    this.isSeeking = false
    this.nextChunkStarted = false // 下一个分片是否已提前启动
    this.pendingNextChunkIndex = null // 待切换的下一个分片索引
    this.pendingNextSoundId = null // 待切换的下一个分片的 soundId
    
    // 进度更新
    this.progressTimer = null
    
    // 注意：audioElement 使用 getter 定义，不在这里初始化
  }

  /**
   * 初始化播放器
   */
  async init() {
    try {
      // 获取分片信息
      this.chunkInfo = await getChunkInfo(this.callId)
      this.totalChunks = this.chunkInfo.totalChunks || 1
      
      console.log(`[ChunkAudioPlayer] 分片信息: totalChunks=${this.totalChunks}`)
      
      if (this.totalChunks === 0) {
        throw new Error('没有可播放的分片')
      }

      // 加载第一片
      await this.loadChunk(0)
      
      // 计算总时长（估算）
      this.updateTotalDuration()
      
      return null // Howler.js 不需要返回 DOM 元素
    } catch (error) {
      console.error('初始化播放器失败:', error)
      this.handleError(error)
      throw error
    }
  }

  /**
   * 加载分片
   */
  async loadChunk(chunkIndex) {
    if (this.isDestroyed || chunkIndex >= this.totalChunks || this.hasNetworkError) {
      return
    }

    // 如果已经加载，直接返回
    if (this.chunkUrls.has(chunkIndex)) {
      console.log(`[ChunkAudioPlayer] 分片 ${chunkIndex} 已加载，跳过重复加载`)
      return
    }

    // 如果正在加载，等待加载完成
    if (this.loadingChunks.has(chunkIndex)) {
      console.log(`[ChunkAudioPlayer] 分片 ${chunkIndex} 正在加载中，等待完成...`)
      while (this.loadingChunks.has(chunkIndex) && !this.isDestroyed) {
        await new Promise(resolve => setTimeout(resolve, 50))
      }
      if (this.chunkUrls.has(chunkIndex)) {
        return
      }
    }

    // 标记为正在加载
    this.loadingChunks.add(chunkIndex)
    this.options.onBuffering(true)
    
    console.log(`[ChunkAudioPlayer] 开始加载分片 ${chunkIndex}`)

    try {
        // 下载分片
      const blob = await downloadChunk(this.callId, chunkIndex)
      console.log(`[ChunkAudioPlayer] 分片 ${chunkIndex} 下载完成，大小: ${blob.size} bytes, 类型: ${blob.type || '未知'}`)

      if (!blob || blob.size === 0) {
        throw new Error(`分片 ${chunkIndex} 无效`)
      }

      // 确定音频格式
      let format = null
      const mimeType = blob.type || ''
      
      if (mimeType.includes('mpeg') || mimeType.includes('mp3')) {
        format = 'mp3'
      } else if (mimeType.includes('wav')) {
        format = 'wav'
      } else if (mimeType.includes('m4a') || mimeType.includes('mp4')) {
        format = 'm4a'
      } else if (mimeType.includes('ogg')) {
        format = 'ogg'
      } else {
        // 如果没有明确的类型，尝试检测文件头
        // 先读取前几个字节来检测格式
        const headerBlob = blob.slice(0, 4)
        const headerBuffer = await headerBlob.arrayBuffer()
        const uint8Array = new Uint8Array(headerBuffer)
        
        // 检测文件头
        // MP3: FF FB 或 FF F3 或 FF F2
        // WAV: 52 49 46 46 (RIFF)
        // M4A: 00 00 00 20 或 00 00 00 18
        if (uint8Array[0] === 0xFF && (uint8Array[1] === 0xFB || uint8Array[1] === 0xF3 || uint8Array[1] === 0xF2)) {
          format = 'mp3'
          console.log(`[ChunkAudioPlayer] 检测到 MP3 格式（通过文件头）`)
        } else if (uint8Array[0] === 0x52 && uint8Array[1] === 0x49 && uint8Array[2] === 0x46 && uint8Array[3] === 0x46) {
          format = 'wav'
          console.log(`[ChunkAudioPlayer] 检测到 WAV 格式（通过文件头）`)
        } else {
          // 默认尝试 mp3
          format = 'mp3'
          console.log(`[ChunkAudioPlayer] 无法检测格式，默认使用 mp3`)
        }
      }

      // 创建 Blob URL（确保有正确的 MIME 类型）
      let finalBlob = blob
      if (!blob.type || !blob.type.startsWith('audio/')) {
      const arrayBuffer = await blob.arrayBuffer()
        const mimeTypeMap = {
          'mp3': 'audio/mpeg',
          'wav': 'audio/wav',
          'm4a': 'audio/mp4',
          'ogg': 'audio/ogg'
        }
        const finalMimeType = mimeTypeMap[format] || 'audio/mpeg'
        finalBlob = new Blob([arrayBuffer], { type: finalMimeType })
        console.log(`[ChunkAudioPlayer] 重新创建 Blob，类型: ${finalMimeType}`)
      }
      
      const blobUrl = URL.createObjectURL(finalBlob)
      this.chunkUrls.set(chunkIndex, blobUrl)

      // 创建 Howl 实例，指定格式（优化配置以减少延迟）
      const howlConfig = {
        src: [blobUrl],
        html5: true, // 使用 HTML5 Audio API，支持更好的控制
        preload: 'auto', // 自动预加载
        format: format ? [format] : undefined, // 指定格式
        // 优化播放性能，减少延迟
        volume: 1.0, // 音量
        onload: () => {
          console.log(`[ChunkAudioPlayer] ✓ 分片 ${chunkIndex} Howl 加载完成，时长: ${howl.duration().toFixed(2)}s`)
          this.chunkDurations.set(chunkIndex, howl.duration())
          this.updateTotalDuration()
          this.loadedChunks.add(chunkIndex)
        },
        onloaderror: (id, error) => {
          console.error(`[ChunkAudioPlayer] ✗ 分片 ${chunkIndex} Howl 加载失败:`, error)
          this.handleError(new Error(`分片 ${chunkIndex} 加载失败: ${error}`))
        },
        onplayerror: (id, error) => {
          console.error(`[ChunkAudioPlayer] ✗ 分片 ${chunkIndex} 播放失败:`, error)
          this.handleError(new Error(`分片 ${chunkIndex} 播放失败: ${error}`))
        }
      }
      
      console.log(`[ChunkAudioPlayer] 创建 Howl 实例，格式: ${format || '自动检测'}`)
      const howl = new Howl(howlConfig)

      this.chunkHowls.set(chunkIndex, howl)
      
      // 等待 Howl 加载完成
      await new Promise((resolve, reject) => {
        let timeoutId = null
        const checkLoaded = () => {
          const state = howl.state()
          if (state === 'loaded') {
            if (timeoutId) clearTimeout(timeoutId)
            resolve()
          } else if (state === 'unloaded') {
            // 如果还没加载，等待一下
            setTimeout(checkLoaded, 100)
          } else {
            // 加载中，继续等待
            setTimeout(checkLoaded, 100)
          }
        }
        
        // 设置超时
        timeoutId = setTimeout(() => {
          if (howl.state() !== 'loaded') {
            reject(new Error(`分片 ${chunkIndex} 加载超时`))
          }
        }, 10000)
        
        // 如果已经加载完成，直接 resolve
        if (howl.state() === 'loaded') {
          if (timeoutId) clearTimeout(timeoutId)
          resolve()
        } else {
          checkLoaded()
        }
      })

      this.loadedChunks.add(chunkIndex)
      this.updateTotalDuration()
      
    } catch (error) {
      console.error(`[ChunkAudioPlayer] ✗ 加载分片 ${chunkIndex} 失败:`, error)
      
      // 使用统一的错误处理方法
      this.handleError(error)
      
      // 如果是网络错误，抛出 NETWORK_ERROR
      const errName = error.name || ''
      const errMessage = error.message || String(error) || ''
      if (errMessage === 'NETWORK_TIMEOUT' || 
          errMessage === 'NETWORK_ERROR' || 
          errName === 'AbortError' ||
          errMessage.includes('timeout') || 
          errMessage.includes('超时') ||
          errMessage.includes('network') ||
          errMessage.includes('fetch') ||
          errMessage.includes('NetworkError') ||
          errMessage.includes('Failed to fetch')) {
        throw new Error('NETWORK_ERROR')
      }
      
      throw error
    } finally {
      this.loadingChunks.delete(chunkIndex)
      if (this.loadingChunks.size === 0) {
        this.options.onBuffering(false)
      }
    }
  }

  /**
   * 统一处理错误，确保网络错误只报告一次
   */
  handleError(error) {
    // 如果已经报告过网络错误，不再报告任何错误
    if (this.hasNetworkError) {
      return
    }
    
    const errorName = error.name || ''
    const errorMessage = error.message || String(error) || ''
    
    // 判断是否为网络错误
    const isNetworkError = errorMessage === 'NETWORK_ERROR' || 
                          errorMessage === 'NETWORK_TIMEOUT' ||
                          errorName === 'AbortError' ||
                          errorMessage.includes('timeout') || 
                          errorMessage.includes('超时') ||
                          errorMessage.includes('network') ||
                          errorMessage.includes('fetch') ||
                          errorMessage.includes('NetworkError') ||
                          errorMessage.includes('Failed to fetch')
    
    if (isNetworkError) {
      // 网络错误，只报告一次，然后停止所有后续请求
      this.hasNetworkError = true
      console.error(`[ChunkAudioPlayer] 网络错误: ${errorMessage}`)
      this.options.onError(new Error('NETWORK_ERROR'))
    } else {
      // 其他错误，正常报告
      this.options.onError(error)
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
      }
    }
    this.totalDuration = total
  }

  /**
   * 开始播放
   */
  async startStreaming() {
    // 确保状态正确初始化
    this.isSeeking = false
    this.options.onLoading(true)
    
    try {
      // 确保第一片已加载
      if (!this.chunkUrls.has(0)) {
        await this.loadChunk(0)
      }

      // 预加载前几个分片，确保流畅播放（更激进的预加载）
      if (this.totalChunks > 1) {
        // 预加载第二个分片（确保第一个播放时第二个已准备好）
        await this.preloadNextChunk(1)
        // 同时预加载第三、第四个分片，建立缓冲
        if (this.totalChunks > 2) {
          this.preloadNextChunk(2)
        }
        if (this.totalChunks > 3) {
          this.preloadNextChunk(3)
        }
      }

      // 开始播放第一片
      await this.playChunk(0)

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
   * 播放指定分片
   */
  async playChunk(chunkIndex) {
    if (this.isDestroyed || chunkIndex >= this.totalChunks || this.hasNetworkError) {
      return false
    }

    // 如果分片还没加载，先加载（这会阻塞，但确保分片已准备好）
    if (!this.chunkUrls.has(chunkIndex)) {
      console.log(`[ChunkAudioPlayer] 分片 ${chunkIndex} 未加载，开始加载...`)
      await this.loadChunk(chunkIndex)
    }

    const howl = this.chunkHowls.get(chunkIndex)
    if (!howl) {
      console.error(`[ChunkAudioPlayer] ✗ 分片 ${chunkIndex} 的 Howl 实例不存在`)
      return false
    }
    
    // 确保 Howl 已加载（优化：使用更短的检查间隔，减少等待时间）
    if (howl.state() !== 'loaded') {
      console.log(`[ChunkAudioPlayer] 等待分片 ${chunkIndex} 加载完成...`)
      await new Promise((resolve) => {
        let attempts = 0
        const maxAttempts = 100 // 最多等待1秒（10ms * 100）
        const checkState = () => {
          if (howl.state() === 'loaded') {
            resolve()
          } else if (attempts >= maxAttempts) {
            // 超时也继续，避免卡死
            console.warn(`[ChunkAudioPlayer] 分片 ${chunkIndex} 加载超时，尝试继续播放`)
            resolve()
          } else {
            attempts++
            setTimeout(checkState, 10) // 10ms 检查间隔，更快响应
          }
        }
        checkState()
      })
    }

    // 停止当前播放的分片（优化：在切换时立即停止，减少重叠）
    if (this.currentChunkIndex >= 0 && this.currentChunkIndex !== chunkIndex) {
      const currentHowl = this.chunkHowls.get(this.currentChunkIndex)
      if (currentHowl) {
        // 立即停止，不等待
        if (currentHowl.playing()) {
          currentHowl.stop()
        }
        // 清除之前的监听器，避免干扰
        currentHowl.off('end')
      }
    }

    // 更新当前分片索引（在播放前更新，确保状态一致）
    this.currentChunkIndex = chunkIndex

    // 计算已播放的分片总时长
    this.playedChunkDurations = 0
    for (let i = 0; i < chunkIndex; i++) {
      this.playedChunkDurations += this.chunkDurations.get(i) || 0
    }

    // 立即预加载下一个分片（如果还没加载），确保无缝切换
    const nextIndex = chunkIndex + 1
    if (nextIndex < this.totalChunks) {
      // 立即开始预加载下一个分片，不等待
      if (!this.chunkUrls.has(nextIndex)) {
        this.preloadNextChunk(nextIndex)
      }
      // 同时预加载再下一个分片，更激进的预加载策略
      if (nextIndex + 1 < this.totalChunks && !this.chunkUrls.has(nextIndex + 1)) {
        this.preloadNextChunk(nextIndex + 1)
      }
    }

    // 播放当前分片（立即播放，不延迟）
    // 确保 Howl 实例处于可播放状态
    let soundId = null
    try {
      soundId = howl.play()
      // 如果播放失败，尝试重新加载
      if (soundId === null || soundId === undefined) {
        console.warn(`[ChunkAudioPlayer] 分片 ${chunkIndex} 播放返回 null，尝试重新加载`)
        await new Promise(resolve => setTimeout(resolve, 10))
        soundId = howl.play()
      }
    } catch (e) {
      console.error(`[ChunkAudioPlayer] 播放分片 ${chunkIndex} 时出错:`, e)
      // 如果播放失败，尝试重新加载后播放
      try {
        await new Promise(resolve => setTimeout(resolve, 10))
        soundId = howl.play()
      } catch (e2) {
        console.error(`[ChunkAudioPlayer] 重试播放分片 ${chunkIndex} 失败:`, e2)
        return false
      }
    }
    
    if (soundId === null || soundId === undefined) {
      console.error(`[ChunkAudioPlayer] 无法获取播放 ID，分片 ${chunkIndex}`)
      return false
    }
    
    // 移除之前的 end 监听器（如果有）
    howl.off('end')

    // 监听播放结束，无缝切换到下一个分片（优化：如果已提前启动，直接切换）
    howl.once('end', () => {
      if (!this.isDestroyed && this.currentChunkIndex === chunkIndex) {
        console.log(`[ChunkAudioPlayer] 分片 ${chunkIndex} 播放结束`)
        
        // 更新已播放时长
        this.playedChunkDurations += this.chunkDurations.get(chunkIndex) || 0
        
        // 检查是否还有下一个分片
        if (nextIndex >= this.totalChunks) {
          // 所有分片播放完成
          console.log(`[ChunkAudioPlayer] 所有分片播放完成`)
          this.handleAllChunksEnded()
        } else {
          // 如果下一个分片已经提前启动（静音播放），立即切换到它（关键优化）
          if (this.pendingNextChunkIndex === nextIndex && this.pendingNextSoundId !== null) {
            const nextHowl = this.chunkHowls.get(nextIndex)
            if (nextHowl && nextHowl.playing(this.pendingNextSoundId)) {
              // 下一个分片已经在静音播放，立即切换到正常音量
              console.log(`[ChunkAudioPlayer] 无缝切换到已启动的分片 ${nextIndex}（从静音切换到正常音量）`)
              
              // 立即将音量切换到正常（使用最短的淡入时间，实现无缝切换）
              nextHowl.volume(1.0, this.pendingNextSoundId)
              
              // 更新状态
              this.currentChunkIndex = nextIndex
              this.playedChunkDurations = 0
              for (let i = 0; i < nextIndex; i++) {
                this.playedChunkDurations += this.chunkDurations.get(i) || 0
              }
              
              // 设置下一个分片的结束监听
              nextHowl.off('end')
              const nextNextIndex = nextIndex + 1
              nextHowl.once('end', () => {
                if (!this.isDestroyed && this.currentChunkIndex === nextIndex) {
                  this.playedChunkDurations += this.chunkDurations.get(nextIndex) || 0
                  if (nextNextIndex >= this.totalChunks) {
                    this.handleAllChunksEnded()
                  } else {
                    this.playChunk(nextNextIndex).catch(error => {
                      console.error(`[ChunkAudioPlayer] 播放下一个分片失败:`, error)
                      this.handleError(error)
                    })
                  }
                }
              }, this.pendingNextSoundId)
              
              // 继续预加载更后面的分片
              if (nextIndex + 1 < this.totalChunks && !this.chunkUrls.has(nextIndex + 1)) {
                this.preloadNextChunk(nextIndex + 1)
              }
              if (nextIndex + 2 < this.totalChunks && !this.chunkUrls.has(nextIndex + 2)) {
                this.preloadNextChunk(nextIndex + 2)
              }
              
              // 重置标记
              this.nextChunkStarted = false
              this.pendingNextChunkIndex = null
              this.pendingNextSoundId = null
              
              return // 直接返回，不需要再调用 playChunk
            }
          }
          
          // 如果没有提前启动，正常播放下一个分片
          const switchToNext = () => {
            const nextHowl = this.chunkHowls.get(nextIndex)
            if (nextHowl && nextHowl.state() === 'loaded') {
              // 立即播放
              this.playChunk(nextIndex).catch(error => {
                console.error(`[ChunkAudioPlayer] 播放下一个分片失败:`, error)
                this.handleError(error)
              })
            } else {
              // 如果还没准备好，快速等待
              const quickWait = async () => {
                let attempts = 0
                const maxAttempts = 20
                while (attempts < maxAttempts && !this.isDestroyed && this.currentChunkIndex === chunkIndex) {
                  const howl = this.chunkHowls.get(nextIndex)
                  if (howl && howl.state() === 'loaded') {
                    this.playChunk(nextIndex).catch(error => {
                      console.error(`[ChunkAudioPlayer] 播放下一个分片失败:`, error)
                      this.handleError(error)
                    })
                    return
                  }
                  await new Promise(resolve => setTimeout(resolve, 5))
                  attempts++
                }
                // 如果还是没准备好，强制加载
                if (!this.chunkUrls.has(nextIndex)) {
                  this.preloadNextChunk(nextIndex).then(() => {
                    this.playChunk(nextIndex).catch(error => {
                      console.error(`[ChunkAudioPlayer] 播放下一个分片失败:`, error)
                      this.handleError(error)
                    })
                  })
                } else {
                  this.playChunk(nextIndex).catch(error => {
                    console.error(`[ChunkAudioPlayer] 播放下一个分片失败:`, error)
                    this.handleError(error)
                  })
                }
              }
              quickWait()
            }
          }
          
          // 执行切换
          switchToNext()
          
          // 继续预加载更后面的分片
          if (nextIndex + 1 < this.totalChunks && !this.chunkUrls.has(nextIndex + 1)) {
            this.preloadNextChunk(nextIndex + 1)
          }
          if (nextIndex + 2 < this.totalChunks && !this.chunkUrls.has(nextIndex + 2)) {
            this.preloadNextChunk(nextIndex + 2)
          }
        }
      }
    }, soundId)

    // 重置下一个分片启动标记
    this.nextChunkStarted = false
    this.pendingNextChunkIndex = null
    this.pendingNextSoundId = null
    
    // 监听播放进度，提前准备下一个分片，确保无缝切换
    const duration = this.chunkDurations.get(chunkIndex) || 0
    if (duration > 0 && nextIndex < this.totalChunks) {
      let preloadTimer = null
      let nextChunkReady = false // 标记下一个分片是否已准备好
      let nextChunkPreloaded = false // 标记是否已开始预加载下一个分片
      
      const checkProgress = () => {
        if (this.isDestroyed || this.currentChunkIndex !== chunkIndex) {
          if (preloadTimer) clearInterval(preloadTimer)
          return
        }

        try {
          const currentSeek = howl.seek(soundId)
          if (currentSeek === null || currentSeek === undefined) {
            return
          }
          const progress = currentSeek / duration
          
          // 在20%时就开始预加载下一个分片，更早准备
          if (progress >= 0.2 && !nextChunkPreloaded) {
            nextChunkPreloaded = true
            if (!this.chunkUrls.has(nextIndex)) {
              this.preloadNextChunk(nextIndex)
            }
            // 同时预加载更后面的分片
            if (nextIndex + 1 < this.totalChunks && !this.chunkUrls.has(nextIndex + 1)) {
              this.preloadNextChunk(nextIndex + 1)
            }
            if (nextIndex + 2 < this.totalChunks && !this.chunkUrls.has(nextIndex + 2)) {
              this.preloadNextChunk(nextIndex + 2)
            }
          }
          
          // 在50%时确保下一个分片已完全准备好
          if (progress >= 0.5 && !nextChunkReady) {
            const nextHowl = this.chunkHowls.get(nextIndex)
            if (nextHowl && nextHowl.state() === 'loaded') {
              nextChunkReady = true
              console.log(`[ChunkAudioPlayer] 分片 ${chunkIndex} 播放到 50%，下一个分片已准备好`)
            } else if (!this.chunkUrls.has(nextIndex)) {
              // 如果还没加载，立即加载并等待完成
              this.preloadNextChunk(nextIndex).then(() => {
                nextChunkReady = true
              }).catch(() => {
                // 加载失败不影响播放
              })
            }
          }
          
          // 在90%时，如果下一个分片还没准备好，强制等待它准备好
          if (progress >= 0.9 && !nextChunkReady) {
            const nextHowl = this.chunkHowls.get(nextIndex)
            if (nextHowl && nextHowl.state() === 'loaded') {
              nextChunkReady = true
            } else {
              // 等待加载完成，使用更短的检查间隔
              const waitForNext = async () => {
                while (!this.isDestroyed && this.currentChunkIndex === chunkIndex) {
                  const howl = this.chunkHowls.get(nextIndex)
                  if (howl && howl.state() === 'loaded') {
                    nextChunkReady = true
                    break
                  }
                  await new Promise(resolve => setTimeout(resolve, 5)) // 5ms 快速检查
                }
              }
              waitForNext()
            }
          }
          
          // 在99.8%时，提前开始播放下一个分片（静音），在当前分片结束时快速切换（关键优化）
          if (progress >= 0.998 && nextChunkReady && !this.nextChunkStarted) {
            const nextHowl = this.chunkHowls.get(nextIndex)
            if (nextHowl && nextHowl.state() === 'loaded' && !nextHowl.playing()) {
              // 标记下一个分片已开始，避免重复启动
              this.nextChunkStarted = true
              
              // 提前开始播放下一个分片（音量设为0，静音播放）
              // 这样可以减少切换时的延迟
              try {
                const nextSoundId = nextHowl.play()
                if (nextSoundId) {
                  // 立即将音量设为0（静音）
                  nextHowl.volume(0, nextSoundId)
                  
                  // 更新状态，准备切换
                  this.pendingNextChunkIndex = nextIndex
                  this.pendingNextSoundId = nextSoundId
                  
                  console.log(`[ChunkAudioPlayer] 分片 ${chunkIndex} 播放到 99.8%，提前启动下一个分片 ${nextIndex}（静音）`)
                }
              } catch (e) {
                console.error(`[ChunkAudioPlayer] 提前启动下一个分片失败:`, e)
                this.nextChunkStarted = false
              }
            }
          }
        } catch (e) {
          // 如果 seek 失败（可能已停止），清除定时器
          if (preloadTimer) clearInterval(preloadTimer)
        }
      }
      preloadTimer = setInterval(checkProgress, 10) // 更频繁检查，10ms，确保及时响应
    }

    console.log(`[ChunkAudioPlayer] ✓ 开始播放分片 ${chunkIndex}`)
    return true
  }

  /**
   * 预加载下一个分片
   */
  async preloadNextChunk(chunkIndex) {
    if (this.isDestroyed || chunkIndex >= this.totalChunks || this.hasNetworkError) {
      return
    }
    
    // 如果已经加载或正在加载，跳过
    if (this.chunkUrls.has(chunkIndex) || this.loadingChunks.has(chunkIndex)) {
      return
    }
    
    // 异步加载，不阻塞，但确保加载完成
    try {
      await this.loadChunk(chunkIndex)
      console.log(`[ChunkAudioPlayer] ✓ 分片 ${chunkIndex} 预加载完成`)
    } catch (error) {
      console.error(`[ChunkAudioPlayer] 预加载分片 ${chunkIndex} 失败:`, error)
    }
  }

  /**
   * 获取当前播放时间
   */
  getCurrentTime() {
    // 如果正在 seeking，直接返回 currentTime，避免计算错误
    if (this.isSeeking) {
      return this.currentTime
    }
    
    if (this.isPaused || !this.isPlaying) {
      return this.currentTime
    }
    
    if (this.currentChunkIndex < 0) {
      return 0
    }
    
    const currentHowl = this.chunkHowls.get(this.currentChunkIndex)
    if (!currentHowl || !currentHowl.playing()) {
      return this.currentTime
    }

    // 已播放的分片时长 + 当前分片的播放进度
    const chunkProgress = currentHowl.seek() || 0
    const calculatedTime = this.playedChunkDurations + chunkProgress
    
    // 只有当计算出的时间明显小于 currentTime 时（可能是 seek 刚完成，位置还没稳定），才使用 currentTime
    // 如果 calculatedTime 大于 currentTime，说明 currentTime 可能是错误的初始值，应该使用 calculatedTime
    // 这样可以避免位置被拉回，同时也能正确更新进度
    if (calculatedTime < this.currentTime - 1) {
      // 计算值明显小于当前值，可能是 seek 刚完成，使用 currentTime
      return this.currentTime
    }
    
    // 否则使用计算值（包括 calculatedTime >= currentTime 的情况）
    return calculatedTime
  }

  /**
   * 启动进度更新
   */
  startProgressUpdate() {
    if (this.progressTimer) {
      clearInterval(this.progressTimer)
    }

    // 添加保护机制：如果 isSeeking 超过 2 秒还没有清除，强制清除它
    let seekingStartTime = null
    const MAX_SEEKING_TIME = 2000 // 2秒

    this.progressTimer = setInterval(() => {
    if (this.isDestroyed) {
        clearInterval(this.progressTimer)
      return
    }
    
      // 保护机制：如果 isSeeking 超过 2 秒，强制清除
      if (this.isSeeking) {
        if (seekingStartTime === null) {
          seekingStartTime = Date.now()
        } else if (Date.now() - seekingStartTime > MAX_SEEKING_TIME) {
          console.warn('[ChunkAudioPlayer] isSeeking 超过 2 秒未清除，强制清除')
          this.isSeeking = false
          seekingStartTime = null
        }
      } else {
        seekingStartTime = null
      }
    
      if (this.isPlaying && !this.isSeeking) {
        const currentTime = this.getCurrentTime()
        // 限制时间范围，避免跳动
        const clampedTime = Math.max(0, Math.min(currentTime, this.totalDuration || 0))
        
        // 只有当计算出的时间明显小于 currentTime 时（可能是 seek 刚完成，位置还没稳定），才使用 currentTime
        // 如果 clampedTime 大于 currentTime，说明 currentTime 可能是错误的初始值，应该更新它
        if (clampedTime < this.currentTime - 0.5) {
          // 计算值明显小于当前值，可能是 seek 刚完成，使用 currentTime 避免位置被拉回
          this.options.onProgress(this.currentTime, this.totalDuration)
        } else {
          // 正常更新（包括 clampedTime >= currentTime 的情况）
          this.currentTime = clampedTime
          this.options.onProgress(clampedTime, this.totalDuration)
        }
      } else if (!this.isPlaying && !this.isSeeking) {
        // 即使暂停也更新一次，确保显示正确
        const currentTime = this.getCurrentTime()
        const clampedTime = Math.max(0, Math.min(currentTime, this.totalDuration || 0))
        
        // 只有当计算出的时间明显小于 currentTime 时，才使用 currentTime
        if (clampedTime < this.currentTime - 0.5) {
          this.options.onProgress(this.currentTime, this.totalDuration)
        } else {
          // 正常更新
          this.currentTime = clampedTime
          this.options.onProgress(clampedTime, this.totalDuration)
        }
      }
    }, 200) // 每 200ms 更新一次，减少跳动
  }

  /**
   * 处理所有分片播放完成
   */
  handleAllChunksEnded() {
    this.isPlaying = false
    this.isPaused = false
    this.currentTime = this.totalDuration
    // 更新进度到最终位置，确保 UI 显示正确
    this.options.onProgress(this.totalDuration, this.totalDuration)
    // 不清理播放器，允许重听
    // this.cleanup()
    this.options.onEnded()
  }

  /**
   * 播放
   */
  async play() {
    if (this.isDestroyed) {
      return Promise.reject(new Error('播放器已销毁'))
    }
    
    // 如果已经播放完成，从头开始播放
    if (this.currentTime >= this.totalDuration && this.totalDuration > 0) {
      console.log(`[ChunkAudioPlayer] 播放完成，从头开始播放`)
      // 重置状态
      this.currentTime = 0
      this.currentChunkIndex = -1
      this.playedChunkDurations = 0
      this.isPaused = false
      this.isPlaying = false
      // 停止所有播放
      for (let i = 0; i < this.totalChunks; i++) {
        const howl = this.chunkHowls.get(i)
        if (howl) {
          howl.stop()
          howl.off('end') // 清除所有监听器
        }
      }
      // 从头开始播放
      await this.playChunk(0)
      this.isPlaying = true
      this.isPaused = false
      this.options.onPlaying()
      return Promise.resolve()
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
    this.currentTime = this.getCurrentTime()
    
    // 暂停当前播放的分片
    if (this.currentChunkIndex >= 0) {
      const currentHowl = this.chunkHowls.get(this.currentChunkIndex)
      if (currentHowl && currentHowl.playing()) {
        currentHowl.pause()
      }
    }
    
    this.options.onPaused()
  }

  /**
   * 恢复播放
   */
  async resume() {
    if (this.isDestroyed || !this.isPaused) {
      return
    }
    
    this.isPaused = false
    this.isPlaying = true
    
    try {
      // 从当前时间位置继续播放
      await this.seekTo(this.currentTime)
      this.options.onPlaying()
    } catch (error) {
      // 如果 seekTo 失败，确保状态正确
      console.error('[ChunkAudioPlayer] resume 失败:', error)
      this.isSeeking = false
      throw error
    }
  }

  /**
   * 跳转到指定时间位置
   */
  async seekTo(targetTime) {
    if (this.isDestroyed || targetTime < 0) {
      return
    }
    
    targetTime = Math.min(targetTime, this.totalDuration || 0)
    this.isSeeking = true
    
    // 使用 try-finally 确保 isSeeking 最终被清除
    try {
      console.log(`[ChunkAudioPlayer] 跳转到时间: ${targetTime.toFixed(2)}s, 总时长: ${this.totalDuration.toFixed(2)}s`)
    
    // 停止当前播放
    const wasPlaying = this.isPlaying && !this.isPaused
    if (wasPlaying) {
      this.pause()
    }
    
    // 如果播放完成，重置状态
    if (this.currentTime >= this.totalDuration && this.totalDuration > 0) {
      this.isPlaying = false
      this.isPaused = false
    }
    
    // 计算目标分片索引和分片内时间
    let accumulatedTime = 0
    let targetChunkIndex = 0
    let timeInChunk = 0
    
    // 确保时间不超过总时长
    const clampedTargetTime = Math.min(targetTime, this.totalDuration)
    
    for (let i = 0; i < this.totalChunks; i++) {
      const chunkDuration = this.chunkDurations.get(i) || 0
      const nextAccumulated = accumulatedTime + chunkDuration
      
      if (clampedTargetTime <= nextAccumulated || i === this.totalChunks - 1) {
        targetChunkIndex = i
        timeInChunk = Math.max(0, clampedTargetTime - accumulatedTime)
        // 确保不超过分片时长
        timeInChunk = Math.min(timeInChunk, chunkDuration)
        break
      }
      accumulatedTime = nextAccumulated
    }
    
    console.log(`[ChunkAudioPlayer] 跳转计算: 目标时间=${targetTime.toFixed(2)}s, 总时长=${this.totalDuration.toFixed(2)}s`)
    console.log(`[ChunkAudioPlayer] 目标分片: ${targetChunkIndex}, 分片时长=${(this.chunkDurations.get(targetChunkIndex) || 0).toFixed(2)}s, 分片内时间: ${timeInChunk.toFixed(2)}s, 累计时长=${accumulatedTime.toFixed(2)}s`)
    
    // 更新当前时间
    this.currentTime = targetTime
    this.playedChunkDurations = accumulatedTime
    
    // 按顺序加载从开始到目标分片的所有分片（如果还没加载）
    // 这样可以确保前面的音频都已加载完成，播放更流畅
    console.log(`[ChunkAudioPlayer] 开始加载从 0 到 ${targetChunkIndex} 的所有分片...`)
    this.options.onBuffering(true)
    
    try {
      // 按顺序加载所有前面的分片
      for (let i = 0; i <= targetChunkIndex; i++) {
        if (this.isDestroyed || this.hasNetworkError) {
          break
        }
        
        // 如果分片还没加载，加载它
        if (!this.chunkUrls.has(i)) {
          console.log(`[ChunkAudioPlayer] 加载分片 ${i} (目标分片: ${targetChunkIndex})`)
          try {
            await this.loadChunk(i)
            // 加载完成后，更新总时长
            this.updateTotalDuration()
          } catch (error) {
            console.error(`[ChunkAudioPlayer] 加载分片 ${i} 失败:`, error)
            // 如果是网络错误，停止加载
            if (error.message === 'NETWORK_ERROR') {
              throw error
            }
            // 其他错误继续加载下一个分片
          }
        } else {
          // 如果已加载，确保 Howl 实例已准备好
          const howl = this.chunkHowls.get(i)
          if (howl && howl.state() !== 'loaded') {
            console.log(`[ChunkAudioPlayer] 等待分片 ${i} 加载完成...`)
            await new Promise((resolve) => {
              const checkState = () => {
                if (howl.state() === 'loaded' || this.isDestroyed) {
                  resolve()
                } else {
                  setTimeout(checkState, 50)
                }
              }
              checkState()
            })
          }
        }
      }
      
      // 所有分片加载完成后，重新计算目标分片索引和位置（因为分片时长可能已经更新）
      this.updateTotalDuration()
      accumulatedTime = 0
      targetChunkIndex = 0
      timeInChunk = 0
      
      for (let i = 0; i < this.totalChunks; i++) {
        const chunkDuration = this.chunkDurations.get(i) || 0
        const nextAccumulated = accumulatedTime + chunkDuration
        
        if (clampedTargetTime <= nextAccumulated || i === this.totalChunks - 1) {
          targetChunkIndex = i
          timeInChunk = Math.max(0, clampedTargetTime - accumulatedTime)
          // 确保不超过分片时长
          timeInChunk = Math.min(timeInChunk, chunkDuration)
          break
        }
        accumulatedTime = nextAccumulated
      }
      
      console.log(`[ChunkAudioPlayer] 重新计算后 - 目标分片: ${targetChunkIndex}, 分片时长=${(this.chunkDurations.get(targetChunkIndex) || 0).toFixed(2)}s, 分片内时间: ${timeInChunk.toFixed(2)}s, 累计时长=${accumulatedTime.toFixed(2)}s`)
      
      // 更新当前时间和已播放时长
      this.currentTime = targetTime
      this.playedChunkDurations = accumulatedTime
      
      console.log(`[ChunkAudioPlayer] 所有前面的分片已加载完成，准备播放目标位置`)
    } catch (error) {
      console.error(`[ChunkAudioPlayer] 加载分片过程中出错:`, error)
      this.isSeeking = false
      this.options.onBuffering(false)
      throw error
    } finally {
      this.options.onBuffering(false)
    }
    
    // 无论之前是否在播放，拖动进度条后都应该开始播放
    // 停止所有正在播放的分片
    for (let i = 0; i < this.totalChunks; i++) {
      const howl = this.chunkHowls.get(i)
      if (howl && howl.playing()) {
        howl.stop()
      }
    }
    
    // 从目标位置开始播放
    const targetHowl = this.chunkHowls.get(targetChunkIndex)
    if (targetHowl) {
      // 确保 Howl 已加载
      if (targetHowl.state() !== 'loaded') {
        console.log(`[ChunkAudioPlayer] 等待目标分片 ${targetChunkIndex} 加载完成...`)
        await new Promise((resolve) => {
          const checkState = () => {
            if (targetHowl.state() === 'loaded') {
              resolve()
            } else {
              setTimeout(checkState, 50)
            }
          }
          checkState()
        })
      }
      
      this.currentChunkIndex = targetChunkIndex
      
      // 先停止，确保干净的状态
      targetHowl.stop()
      
      // 播放目标分片
      let soundId = null
      
      // 如果需要从分片中间开始播放
      if (timeInChunk > 0 && timeInChunk < (this.chunkDurations.get(targetChunkIndex) || 0)) {
        // 先播放，然后设置位置
        soundId = targetHowl.play()
        
        // 立即暂停，设置位置，然后恢复播放
        targetHowl.pause(soundId)
        
        // 保存重新计算后的值，确保闭包使用正确的值
        const finalTargetTime = targetTime
        const finalAccumulatedTime = accumulatedTime
        const finalTimeInChunk = timeInChunk
        
        // 设置播放位置（使用闭包保存 soundId 和相关变量）
        const setPosition = (id) => {
          try {
            const actualSeek = targetHowl.seek(finalTimeInChunk, id)
            console.log(`[ChunkAudioPlayer] 设置播放位置: ${finalTimeInChunk.toFixed(2)}s, 实际位置: ${actualSeek?.toFixed(2) || 'N/A'}s`)
            
            // 验证位置
            if (actualSeek !== undefined) {
              const diff = Math.abs(actualSeek - finalTimeInChunk)
              if (diff > 0.2) {
                console.warn(`[ChunkAudioPlayer] 位置设置有误差，期望: ${finalTimeInChunk.toFixed(2)}s, 实际: ${actualSeek.toFixed(2)}s, 误差: ${diff.toFixed(2)}s`)
                // 如果误差较大，尝试再次设置
                if (diff > 0.5) {
                  setTimeout(() => {
                    const retrySeek = targetHowl.seek(finalTimeInChunk, id)
                    console.log(`[ChunkAudioPlayer] 重试设置位置: ${retrySeek?.toFixed(2) || 'N/A'}s`)
                    // 重试后也更新位置
                    if (retrySeek !== undefined) {
                      this.currentTime = finalAccumulatedTime + retrySeek
                    }
                  }, 50)
                }
              }
            }
            
            // 关键：更新 currentTime 和 playedChunkDurations，使用重新计算后的值
            this.currentTime = finalTargetTime
            this.playedChunkDurations = finalAccumulatedTime
            
            // 恢复播放
            targetHowl.play(id)
            
            // 位置设置完成后，清除 seeking 标志并更新进度
            // 使用 setTimeout 确保播放已开始，避免进度更新立即覆盖位置
            setTimeout(() => {
              this.isSeeking = false
              // 再次确认位置
              this.currentTime = finalTargetTime
              this.playedChunkDurations = finalAccumulatedTime
              this.options.onProgress(finalTargetTime, this.totalDuration)
            }, 50)
          } catch (e) {
            console.error(`[ChunkAudioPlayer] 设置播放位置失败:`, e)
            // 如果设置失败，至少恢复播放
            if (id) {
              targetHowl.play(id)
            }
            // 即使失败也要更新状态
            this.currentTime = finalTargetTime
            this.playedChunkDurations = finalAccumulatedTime
            this.isSeeking = false
            this.options.onProgress(finalTargetTime, this.totalDuration)
          }
        }
        
        // 使用 setTimeout 确保暂停已生效
        setTimeout(() => setPosition(soundId), 20)
      } else {
        // 从分片开始播放
        soundId = targetHowl.play()
      }
      
      // 移除之前的 end 监听器（如果有）
      targetHowl.off('end')
      
      // 监听播放结束（确保 soundId 已定义）
      if (soundId !== null) {
        targetHowl.once('end', () => {
          if (!this.isDestroyed && this.currentChunkIndex === targetChunkIndex) {
            this.playedChunkDurations += this.chunkDurations.get(targetChunkIndex) || 0
            
            const nextIndex = targetChunkIndex + 1
            if (nextIndex >= this.totalChunks) {
              this.handleAllChunksEnded()
            } else {
              this.playChunk(nextIndex).catch(error => {
                console.error(`[ChunkAudioPlayer] 播放下一个分片失败:`, error)
                this.handleError(error)
              })
              if (nextIndex + 1 < this.totalChunks) {
                this.preloadNextChunk(nextIndex + 1)
              }
            }
          }
        }, soundId)
      }
      
      this.isPlaying = true
      this.isPaused = false
      this.options.onPlaying()
      
      // 如果是从分片开始播放（timeInChunk === 0），稍微延迟清除 seeking 标志
      // 这样可以确保播放已开始，避免进度更新立即覆盖位置
      // 如果是从分片中间开始播放，isSeeking 会在 setPosition 中被清除
      if (timeInChunk === 0 || timeInChunk >= (this.chunkDurations.get(targetChunkIndex) || 0)) {
        // 确保使用重新计算后的值
        this.currentTime = targetTime
        this.playedChunkDurations = accumulatedTime
        
        // 延迟清除 seeking 标志，确保播放已开始
        setTimeout(() => {
          this.isSeeking = false
          // 再次确认位置
          this.currentTime = targetTime
          this.playedChunkDurations = accumulatedTime
          this.options.onProgress(targetTime, this.totalDuration)
        }, 50)
      }
      // 否则，isSeeking 会在 setPosition 中被清除
    } else {
      // 如果 targetHowl 不存在，也要清除 seeking 标志
      this.isSeeking = false
      this.options.onProgress(targetTime, this.totalDuration)
    }
    } catch (error) {
      // 如果发生错误，确保清除 isSeeking 状态
      console.error('[ChunkAudioPlayer] seekTo 发生错误:', error)
      this.isSeeking = false
      throw error
    } finally {
      // 最终保护：如果 isSeeking 仍然为 true（可能异步清除失败），在 1 秒后强制清除
      if (this.isSeeking) {
        setTimeout(() => {
          if (this.isSeeking && !this.isDestroyed) {
            console.warn('[ChunkAudioPlayer] seekTo 完成后 isSeeking 仍未清除，强制清除')
            this.isSeeking = false
          }
        }, 1000)
      }
    }
  }

  /**
   * 停止并清理
   */
  cleanup() {
    this.isDestroyed = true
    this.isPlaying = false
    this.isPaused = false
    this.isSeeking = false // 确保清除 seeking 状态
    
    // 重置提前启动标记
    this.nextChunkStarted = false
    this.pendingNextChunkIndex = null
    this.pendingNextSoundId = null
    
    // 停止所有播放
    for (let i = 0; i < this.totalChunks; i++) {
      const howl = this.chunkHowls.get(i)
      if (howl) {
        howl.stop()
        howl.unload()
      }
    }
    
    // 释放 Blob URL
    this.chunkUrls.forEach(url => {
      URL.revokeObjectURL(url)
    })
    
    // 清理定时器
    if (this.progressTimer) {
      clearInterval(this.progressTimer)
      this.progressTimer = null
    }
    
    // 清空数据
    this.chunkUrls.clear()
    this.chunkDurations.clear()
    this.chunkHowls.clear()
    this.loadedChunks.clear()
    this.loadingChunks.clear()
  }

  /**
   * 销毁播放器
   */
  destroy() {
    this.cleanup()
  }

  /**
   * 获取 audio 元素（用于兼容，返回 null）
   */
  get audioElement() {
    return null
  }
}
