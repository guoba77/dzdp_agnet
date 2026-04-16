/** 本地登录态（可后续替换为真实 token） */
export const TOKEN_KEY = 'merchant_token'

export function setLoginToken(token) {
  uni.setStorageSync(TOKEN_KEY, token || '1')
}

export function getLoginToken() {
  return uni.getStorageSync(TOKEN_KEY) || ''
}

export function clearLoginToken() {
  try {
    uni.removeStorageSync(TOKEN_KEY)
  } catch (e) {}
}

export function isLoggedIn() {
  return !!getLoginToken()
}
