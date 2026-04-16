import { http } from '../utils/request.js'

const JSON_HEADERS = { Accept: 'application/json' }

/** 店长端：当前 JWT 对应主店详情 */
export async function getMyShopApi() {
  return http.get('/api/v1/shops/me', {
    header: JSON_HEADERS
  })
}

/**
 * 店长端：主店评论分页
 * @param {{ page?: number, page_size?: number, keyword?: string }} params
 */
export async function getMyShopCommentsApi(params = {}) {
  const page = Math.max(1, Number(params.page || 1) || 1)
  const rawSize = Number(params.page_size || 20) || 20
  const page_size = Math.min(200, Math.max(1, rawSize))
  const data = { page, page_size }
  const kw = params.keyword != null ? String(params.keyword).trim() : ''
  if (kw) data.keyword = kw
  return http.get('/api/v1/shops/me/comments', {
    data,
    header: JSON_HEADERS
  })
}
