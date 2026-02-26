import Request from '@/http/'
import API from '@/http/api'
import taskOpions from '@/options/task';
import { formatDate } from '@/utils/date'
// 获取策略列表
export async function getList(data) {
  const res = await Request.getData('post', `${API.strategy.list}`, data)
  if (res?.data) {
    res.data.content.forEach(item => {
      item.typeLabel = taskOpions.typeList.find(value => value.value === item.functionType)?.label
      item.createTime = formatDate(item.createTime, 'YYYY-MM-DD HH:mm:ss')
      item.updateTime = formatDate(item.updateTime, 'YYYY-MM-DD HH:mm:ss')
    })
  }
  return res
}
// 获取luna标签
export async function getLunaLabel(data) {
  const res = await Request.getData('get', `${API.strategy.label}`, data)
  return res
}
// 获取机器人列表
export async function getRobotList(data) {
  const res = await Request.getData('get', `${API.strategy.robot}`, data)
  return res
}
export async function getivrList(data) {
  const res = await Request.getData('get', `${API.strategy.ivrList}`, data)
  return res
}
// 复制策略
export async function copyStratery(data) {
  const res = await Request.getData('get', `${API.strategy.copy}`, data)
  return res
}
// 删除策略
export async function delStratery(data) {
  const res = await Request.getData('get', `${API.strategy.del}/${data.strategyId}`)
  return res
}
// 修改策略状态
export async function changeStatus(data) {
  const res = await Request.getData('get', `${API.strategy.status}`, data)
  return res
}
// 新增策略
export async function addStratery(data) {
  const res = await Request.getData('post', `${API.strategy.add}`, data)
  return res
}
// 新增策略草稿
export async function addStrateryDraft(data) {
  const res = await Request.getData('post', `${API.strategy.draft}`, data)
  return res
}
// 获取线路列表
export async function getLineList(data) {
  const res = await Request.getData('get', `${API.strategy.line}`, data)
  return res
}
// 策略详情
export async function getStrateryDetail(data) {
  const res = await Request.getData('get', `${API.strategy.detail}`, data)
  return res
}
// 编辑策略
export async function editStratery(data) {
  const res = await Request.getData('post', `${API.strategy.update}`, data)
  return res
}
// 获取默认线路
export async function getDefaultLine() {
  const res = await Request.getData('get', `${API.strategy.defaultLine}`)
  return res
}
// 获取默认线路
export async function getWabaList(data) {
  const res = await Request.getData('post', `${API.strategy.waba}`, data)
  return res
}
