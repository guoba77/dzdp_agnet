import { http } from '../utils/request.js'

export async function loginApi({ username, password }) {
  const body = {
    username: (username || '').trim(),
    password: password || ''
  }
  return http.post('/api/v1/auth/login', body, {
    header: { 'Content-Type': 'application/json' }
  })
}

export async function getMeApi() {
  return http.get('/api/v1/auth/me', {
    header: { Accept: 'application/json' }
  })
}
