import api from './api'
import Axios from './axios'

function request(_method, url, data, isParams) {
  const method = _method.toLowerCase()
  if (isParams) {
    return Axios.request({
      url,
      method,
      params: data
    })
  }
  if (method === 'put' || method === 'post' || method === 'patch') {
    return Axios.request({
      url,
      method,
      data
    })
  }
  return Axios.request({
    url,
    method,
    params: data
  })
}

async function getData(_method, url, data, isParams = false) {
  const res = await request(_method, url, data, isParams)
  //   console.log(res)
  return res
}

async function send(_method, url, data, isParams = false) {
  const res = await getData(_method, url, data, isParams)
  return res
}

async function sendFormdata(_method, url, _data) {
  const method = _method.toLowerCase()
  const data = new FormData()
  Object.keys(_data).forEach((item) => {
    if (_data[item]) {
      data.append(item, _data[item])
    }
  })
  const res = await Axios.request({
    url,
    method,
    data,
    headers: { 'Content-Type': 'multipart/form-data' }
  })
  return res
}
export default {
  getData,
  send,
  sendFormdata
}
export const API = api
