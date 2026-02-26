import Request from '@/http/'
import API from '@/http/api'

export async function logout(data) {
  const res = await Request.getData('get', `${API.login.logout}`, { data })
  // console.log(res);
  return res
}
export async function getMessageList(data) {
  const res = await Request.getData('post', `${API.meaasge.list}`, data)
  // console.log(res);
  return res
}
export async function readMessage(data) {
  const res = await Request.getData('get', `${API.meaasge.read}`, data)
  // console.log(res);
  return res
}
