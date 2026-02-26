import Request from '@/http/'
import API from '@/http/api'
import { formatDate } from '@/utils/date'
import envConfig from '@/config/env'

// 获取baseURL
function getBaseURL() {
  if (envConfig.proxyEnabled) {
    return envConfig.apiBaseUrl
  } else {
    return envConfig.apiUrl
  }
}

// 获取任务执行明细列表
export async function getList(data) {
  const res = await Request.getData('post', `${API.task.task}`, data)
  return res
}

// 下载模板（返回文件流）
export async function downloadTemplate() {
  try {
    const token = localStorage.getItem('x-auth-token')
    const baseURL = getBaseURL()
    const url = `${baseURL}${API.task.template}`
    
    const response = await fetch(url, {
      method: 'GET',
      headers: {
        'token': token || ''
      }
    })
    
    if (!response.ok) {
      throw new Error('下载模板失败')
    }
    
    const blob = await response.blob()
    
    // 创建下载链接
    const downloadUrl = window.URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = downloadUrl
    link.download = '案件上传模板.xlsx' // 可以根据实际文件名调整
    document.body.appendChild(link)
    link.click()
    document.body.removeChild(link)
    window.URL.revokeObjectURL(downloadUrl)
    
    return blob
  } catch (error) {
    console.error('下载模板失败:', error)
    throw error
  }
}

// 上传案件（使用FormData）
export async function uploadCases(file, taskGroupCollectId) {
  try {
    const formData = new FormData()
    formData.append('file', file)
    if (taskGroupCollectId) {
      formData.append('taskGroupCollectId', taskGroupCollectId)
    }
    
    const res = await Request.sendFormdata('post', `${API.task.create}`, {
      file: file,
      taskGroupCollectId: taskGroupCollectId
    })
    return res
  } catch (error) {
    console.error('上传案件失败:', error)
    throw error
  }
}

// 执行失败案件
export async function executeFailCases(jobId) {
  const res = await Request.getData('get', `${API.task.executeFail}`, { jobId }, true)
  return res
}

// 批量执行失败案件
export async function executeFailCasesBatch(jobIds) {
  const res = await Request.getData('post', `${API.task.executeFailBatch}`, jobIds)
  return res
}

// 全量执行
export async function executeCompleteCases(jobId) {
  const res = await Request.getData('get', `${API.task.executeComplete}`, { jobId }, true)
  return res
}
