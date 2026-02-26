import Request from '@/http/'
import API from '@/http/api'
import Axios from '@/http/axios'
import { formatDate } from '@/utils/date'

// 获取Axios的baseURL配置
const getBaseURL = () => {
  return Axios.defaults.baseURL || ''
}

// 获取通话明细
export async function getList(data) {
  const res = await Request.getData('post', `${API.callDetail.list}`, data)
  if (res?.data) {
    res.data.content.forEach(item => {
      item.callStartTime = item.callStartTime ? formatDate(item.callStartTime, 'YYYY-MM-DD HH:mm:ss') : null
      item.answerTime = item.answerTime ? formatDate(item.answerTime, 'YYYY-MM-DD HH:mm:ss') : null
    })
  }
  return res
}

// 获取项目列表（甲方列表）
export async function getTenantList() {
  const res = await Request.getData('get', `${API.tenant.list}`)
  return res
}

// 获取策略列表（使用任务策略接口）
export async function getStrategyList(data) {
  const res = await Request.getData('get', `${API.callDetail.stratey}`, data)
  return res
}

// 获取标签列表
export async function getLabelList(data) {
  const res = await Request.getData('get', `${API.strategy.label}`, data)
  return res
}

// 获取下载地址
export async function getUrl(data) {
  const res = await Request.getData('get', `${API.callDetail.url}`, data)
  return res
}

// 获取音频文件（返回blob）- 保留用于兼容
export async function getAudioFile(callId) {
  try {
    // 使用fetch直接获取blob，避免axios拦截器处理
    const token = localStorage.getItem('x-auth-token')
    const baseURL = getBaseURL()
    const url = `${baseURL}${API.callDetail.url}?callId=${callId}`
    
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'token': token || ''
      }
    })
    
    if (!response.ok) {
      throw new Error('获取音频失败')
    }
    
    const blob = await response.blob()
    return blob
  } catch (error) {
    console.error('获取音频文件失败:', error)
    throw error
  }
}

// 获取分片信息
export async function getChunkInfo(callId) {
  try {
    const token = localStorage.getItem('x-auth-token')
    const baseURL = getBaseURL()
    const url = `${baseURL}${API.callDetail.chunkInfo}?callId=${callId}`
    
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'token': token || ''
      }
    })
    
    if (!response.ok) {
      throw new Error('获取分片信息失败')
    }
    
    const data = await response.json()
    return data
  } catch (error) {
    console.error('获取分片信息失败:', error)
    throw error
  }
}

// 下载分片
export async function downloadChunk(callId, chunkIndex) {
  const token = localStorage.getItem('x-auth-token')
  const baseURL = getBaseURL()
  const url = `${baseURL}${API.callDetail.chunkDownload}?callId=${callId}&chunkIndex=${chunkIndex}`
  
  // 创建超时控制器
  const controller = new AbortController()
  const timeoutId = setTimeout(() => controller.abort(), 30000) // 30秒超时
  
  try {
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'token': token || ''
      },
      signal: controller.signal
    })
    
    clearTimeout(timeoutId)
    
    if (!response.ok) {
      throw new Error(`下载分片 ${chunkIndex} 失败: ${response.status} ${response.statusText}`)
    }
    
    // 获取 Content-Type，如果没有则尝试推断
    let contentType = response.headers.get('Content-Type')
    
    // 如果没有 Content-Type，尝试从 URL 或默认使用 mp3
    if (!contentType) {
      // 尝试常见的音频格式
      const audioTypes = ['audio/mpeg', 'audio/mp3', 'audio/wav', 'audio/m4a', 'audio/ogg']
      // 默认使用 mp3
      contentType = 'audio/mpeg'
      console.log(`[downloadChunk] 未检测到 Content-Type，使用默认: ${contentType}`)
    }
    
    // 创建指定类型的 Blob
    const blob = await response.blob()
    
    // 如果 blob 的 type 为空，使用检测到的类型重新创建
    if (!blob.type && contentType) {
      const arrayBuffer = await blob.arrayBuffer()
      return new Blob([arrayBuffer], { type: contentType })
    }
    
    return blob
  } catch (error) {
    clearTimeout(timeoutId)
    console.error(`下载分片 ${chunkIndex} 失败:`, error)
    
    // 判断错误类型
    const errorName = error.name || ''
    const errorMessage = error.message || error.toString() || ''
    
    if (errorName === 'AbortError' || 
        errorMessage.includes('timeout') || 
        errorMessage.includes('超时') ||
        errorMessage.includes('TIMEOUT')) {
      throw new Error('NETWORK_TIMEOUT') // 超时错误
    } else if (errorName === 'TypeError' && errorMessage.includes('fetch') ||
               errorMessage.includes('Failed to fetch') || 
               errorMessage.includes('NetworkError') ||
               errorMessage.includes('network') ||
               errorMessage.includes('NETWORK_ERROR')) {
      throw new Error('NETWORK_ERROR') // 网络错误
    } else {
      throw error
    }
  }
}