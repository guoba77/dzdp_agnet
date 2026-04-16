import { getLoginToken } from './auth.js'

export const API_BASE_URL_KEY = 'api_base_url'
const DEFAULT_API_BASE_URL = 'http://192.168.1.7:8010'

export function getApiBaseUrl() {
  const saved = uni.getStorageSync(API_BASE_URL_KEY)
  return (saved || DEFAULT_API_BASE_URL).replace(/\/+$/, '')
}

export function setApiBaseUrl(url) {
  const v = String(url || '').trim().replace(/\/+$/, '')
  if (!v) return
  uni.setStorageSync(API_BASE_URL_KEY, v)
}

function request({ url, method = 'GET', data, header = {}, timeout = 12000 }) {
  return new Promise((resolve, reject) => {
    const token = getLoginToken()
    const finalHeader = {
      ...header
    }
    if (token) {
      finalHeader.Authorization = `Bearer ${token}`
    }
    uni.request({
      url: `${getApiBaseUrl()}${url}`,
      method,
      data,
      timeout,
      header: finalHeader,
      success(res) {
        const ok = res && res.statusCode >= 200 && res.statusCode < 300
        if (!ok) {
          reject({
            statusCode: res.statusCode,
            data: res.data
          })
          return
        }
        resolve(res.data)
      },
      fail(err) {
        reject(err)
      }
    })
  })
}

export const http = {
  get(url, options = {}) {
    return request({ url, method: 'GET', ...options })
  },
  post(url, data, options = {}) {
    return request({ url, method: 'POST', data, ...options })
  },
  put(url, data, options = {}) {
    return request({ url, method: 'PUT', data, ...options })
  },
  delete(url, options = {}) {
    return request({ url, method: 'DELETE', ...options })
  },
  request
}
