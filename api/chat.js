import { getApiBaseUrl } from '../utils/request.js'
import { getLoginToken } from '../utils/auth.js'
import { http } from '../utils/request.js'

function processSseLine(line, handlers) {
  const { onToken, onChart, onDone, onError } = handlers
  const text = String(line || '').trim()
  if (!text) return
  let payload = ''
  if (text.startsWith('data:')) {
    payload = text.slice(5).trim()
  } else if (text.startsWith('message')) {
    const idx = text.indexOf('{')
    payload = idx >= 0 ? text.slice(idx).trim() : ''
  } else if (text.startsWith('{') || text === '[DONE]') {
    payload = text
  } else {
    return
  }
  if (!payload) return
  if (payload === '[DONE]') {
    onDone && onDone()
    return
  }
  try {
    const evt = JSON.parse(payload)
    if (evt.type === 'token') {
      onToken && onToken(evt.content || '')
      return
    }
    if (evt.type === 'chart') {
      onChart && onChart(evt)
      return
    }
    if (evt.type === 'status') {
      return
    }
    if (evt.type === 'done') {
      onDone && onDone(evt.full_response || '')
      return
    }
    if (evt.type === 'error') {
      onError && onError(evt.message || 'SSE error')
      return
    }
  } catch (e) {
    // ignore non-json lines
  }
}

function processSseChunk(chunkText, state, handlers) {
  state.buffer += String(chunkText || '')
  const lines = state.buffer.split(/\r?\n/)
  state.buffer = lines.pop() || ''
  for (const line of lines) {
    processSseLine(line, handlers)
  }
}

function streamByFetch(url, body, handlers) {
  const token = getLoginToken()
  return fetch(url, {
    method: 'POST',
    headers: {
      Authorization: token ? `Bearer ${token}` : '',
      'Content-Type': 'application/json',
      Accept: 'text/event-stream'
    },
    body: JSON.stringify(body)
  }).then(async (res) => {
    if (!res.ok) {
      throw new Error(`HTTP_${res.status}`)
    }
    if (!res.body || !res.body.getReader) {
      throw new Error('NO_STREAM_READER')
    }
    const reader = res.body.getReader()
    const decoder = new TextDecoder('utf-8')
    const state = { buffer: '' }
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      processSseChunk(decoder.decode(value, { stream: true }), state, handlers)
    }
    if (state.buffer) processSseLine(state.buffer, handlers)
  })
}

function streamByXhr(url, body, handlers) {
  return new Promise((resolve, reject) => {
    if (typeof XMLHttpRequest === 'undefined') {
      reject(new Error('NO_XHR'))
      return
    }
    const xhr = new XMLHttpRequest()
    let lastPos = 0
    const state = { buffer: '' }
    xhr.open('POST', url, true)
    xhr.setRequestHeader('Authorization', `Bearer ${getLoginToken()}`)
    xhr.setRequestHeader('Content-Type', 'application/json')
    xhr.setRequestHeader('Accept', 'text/event-stream')
    xhr.onreadystatechange = () => {
      if (xhr.readyState === 2) {
        const code = xhr.status || 0
        if (code < 200 || code >= 300) {
          reject(new Error(`HTTP_${code}`))
        }
      }
      if (xhr.readyState === 3 || xhr.readyState === 4) {
        const text = xhr.responseText || ''
        const delta = text.slice(lastPos)
        lastPos = text.length
        if (delta) processSseChunk(delta, state, handlers)
      }
      if (xhr.readyState === 4) {
        if (state.buffer) processSseLine(state.buffer, handlers)
        const code = xhr.status || 0
        if (code >= 200 && code < 300) resolve()
        else reject(new Error(`HTTP_${code}`))
      }
    }
    xhr.onerror = () => reject(new Error('XHR_NETWORK_ERROR'))
    xhr.send(JSON.stringify(body))
  })
}

function streamByUniRequest(url, body, handlers) {
  return new Promise((resolve, reject) => {
    uni.request({
      url,
      method: 'POST',
      timeout: 20000,
      header: {
        Authorization: `Bearer ${getLoginToken()}`,
        'Content-Type': 'application/json',
        Accept: 'text/event-stream'
      },
      data: body,
      success(res) {
        if (!(res && res.statusCode >= 200 && res.statusCode < 300)) {
          reject(new Error(`HTTP_${res && res.statusCode}`))
          return
        }
        const raw = typeof res.data === 'string' ? res.data : ''
        const lines = raw.split(/\r?\n/)
        lines.forEach((line) => processSseLine(line, handlers))
        resolve()
      },
      fail(err) {
        reject(err)
      }
    })
  })
}

/**
 * 流式对话（SSE）。chart_preferences 与后端一致，例如：
 * `{ max_charts: 3, preferred_types: ['bar','line','radar'] }`
 * preferred_types 可选：bar | line | pie | donut | stacked_bar | heatmap | radar
 */
export async function streamChatApi({
  sessionId,
  message,
  needCharts,
  requestedDimensions,
  chartPreferences,
  onToken,
  onChart,
  onDone,
  onError
}) {
  const url = `${getApiBaseUrl()}/api/v1/chat/stream`
  const body = {
    session_id: sessionId,
    message
  }
  if (needCharts != null) body.need_charts = !!needCharts
  if (Array.isArray(requestedDimensions) && requestedDimensions.length) {
    body.requested_dimensions = requestedDimensions.map((x) => String(x))
  }
  if (chartPreferences != null && typeof chartPreferences === 'object') {
    body.chart_preferences = chartPreferences
  }
  const handlers = { onToken, onChart, onDone, onError }
  try {
    if (typeof fetch === 'function') {
      await streamByFetch(url, body, handlers)
      return
    }
    if (typeof XMLHttpRequest !== 'undefined') {
      await streamByXhr(url, body, handlers)
      return
    }
    await streamByUniRequest(url, body, handlers)
  } catch (e) {
    onError && onError(e && e.message ? e.message : '请求失败')
  }
}

export async function getChatSessionsApi() {
  const data = await http.get('/api/v1/chat/sessions')
  return (data && data.sessions) || []
}

export async function getQuickQuestionsApi() {
  const data = await http.get('/api/v1/chat/quick-questions', {
    header: { Accept: 'application/json' }
  })
  const items = Array.isArray(data && data.items) ? data.items : []
  return items
    .map((it) => ({
      id: it && it.id != null ? String(it.id) : '',
      text: it && it.text != null ? String(it.text) : ''
    }))
    .filter((it) => !!it.text)
}

export async function deleteChatSessionApi(sessionId) {
  return http.delete(`/api/v1/chat/sessions/${encodeURIComponent(sessionId)}`)
}

export async function getChatSessionHistoryApi(sessionId, params = {}) {
  const page = Math.max(1, Number(params.page || 1) || 1)
  const pageSizeRaw = Number(params.page_size || params.pageSize || 10) || 10
  const pageSize = Math.min(100, Math.max(1, pageSizeRaw))
  const query = `?page=${page}&page_size=${pageSize}`
  const data = await http.get(
    `/api/v1/chat/sessions/${encodeURIComponent(sessionId)}/history${query}`
  )
  if (Array.isArray(data)) {
    return {
      items: data,
      page,
      page_size: pageSize,
      has_more: false
    }
  }
  const items = Array.isArray(data && data.items)
    ? data.items
    : Array.isArray(data && data.records)
      ? data.records
      : []
  return {
    items,
    page: Number((data && data.page) || page) || page,
    page_size: Number((data && data.page_size) || pageSize) || pageSize,
    has_more: !!(data && data.has_more)
  }
}
