import Request from '@/http/'
import API from '@/http/api'

export async function login(data) {
  const res = await Request.getData('post', `${API.user.login}`, data)
  return res
}
export async function publicKey(data) {
  const res = await Request.getData('get', `${API.user.publicKey}`, data)
  return res
}
