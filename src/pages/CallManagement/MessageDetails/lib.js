import Request from '@/http/'
import API from '@/http/api'
import { formatDate } from '@/utils/date'

// 获取消息触达明细列表
export async function getMessageList(data) {
  const res = await Request.getData('post', `${API.message.list}`, data)
  if (res?.data) {
    res.data.content.forEach(item => {
      item.startTime = item.startTime ? formatDate(item.startTime, 'YYYY-MM-DD HH:mm:ss') : null
    })
  }
  return res
}

// 获取项目列表（甲方列表）
export async function getTenantList() {
  const res = await Request.getData('get', `${API.tenant.list}`)
  return res
}

// 获取策略列表
export async function getStrategyList(data) {
  const res = await Request.getData('get', `${API.callDetail.stratey}`, data)
  return res
}

