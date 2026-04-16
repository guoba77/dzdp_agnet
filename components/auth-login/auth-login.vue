<template>
  <view class="login-page">
    <view class="login-brand">
      <view class="login-brand__logo">餐</view>
      <text class="login-brand__title">商家智能助手</text>
      <text class="login-brand__sub">AI 经营分析</text>
    </view>

    <view class="login-card">
      <view class="login-field">
        <text class="login-field__label">账号</text>
        <view class="login-field__input">
          <input
            class="login-field__native"
            type="text"
            maxlength="64"
            :value="username"
            :adjust-position="false"
            placeholder="请输入账号"
            placeholder-class="login-placeholder"
            @input="onUsernameInput"
          />
        </view>
      </view>
      <view class="login-field">
        <text class="login-field__label">密码</text>
        <view class="login-field__input">
          <input
            class="login-field__native"
            password
            type="text"
            :value="password"
            :adjust-position="false"
            placeholder="请输入密码"
            placeholder-class="login-placeholder"
            @input="onPasswordInput"
          />
        </view>
      </view>

      <view
        class="login-submit"
        hover-class="login-submit--active"
        :hover-stay-time="100"
        @tap="handleLogin"
      >
        <text class="login-submit__text">登录</text>
      </view>
    </view>

  </view>
</template>

<script setup>
import { ref } from 'vue'
import { setLoginToken } from '../../utils/auth.js'
import { loginApi } from '../../api/auth.js'

const emit = defineEmits(['success'])

const username = ref('')
const password = ref('')
const loading = ref(false)

const onUsernameInput = (e) => {
  username.value = (e.detail.value || '').trim()
}

const onPasswordInput = (e) => {
  password.value = e.detail.value || ''
}

const doLogin = ({ username: u, password: p }) => {
  if (loading.value) return
  const un = (u || '').trim()
  const pw = p || ''
  if (!un) {
    uni.showToast({ title: '请输入账号', icon: 'none' })
    return
  }
  if (!pw) {
    uni.showToast({ title: '请输入密码', icon: 'none' })
    return
  }
  loading.value = true
  loginApi({ username: un, password: pw })
    .then((data) => {
      setLoginToken(data.access_token)
      emit('success')
    })
    .catch((err) => {
      const data = err && err.data
      const msg =
        (data && (data.detail || data.message || data.error)) || '登录失败，请核对接口'
      uni.showToast({ title: String(msg).slice(0, 18), icon: 'none' })
    })
    .finally(() => {
      loading.value = false
    })
}

const handleLogin = () => {
  doLogin({
    username: username.value,
    password: password.value
  })
}

</script>

<style lang="scss" scoped>
$primary: #2f8cff;
$bg-page: #f4f8ff;
$bg-card: #ffffff;
$text-main: #1f2937;
$text-sub: #8a94a6;
$border: #e8edf3;
$shadow: 0 10px 28px rgba(21, 35, 56, 0.08);

.login-page {
  position: fixed;
  top: 0;
  right: 0;
  bottom: 0;
  left: 0;
  z-index: 1;
  width: 100%;
  box-sizing: border-box;
  min-height: 0;
  height: auto;
  padding: 28px 16px 20px;
  padding-top: calc(80px + env(safe-area-inset-top));
  background:
    radial-gradient(120px 120px at 14% 7%, rgba(47, 140, 255, 0.2) 0%, rgba(47, 140, 255, 0) 72%),
    radial-gradient(160px 160px at 86% 10%, rgba(115, 182, 255, 0.16) 0%, rgba(115, 182, 255, 0) 72%),
    linear-gradient(180deg, #f9fcff 0%, $bg-page 56%, #f3f7ff 100%);
  overflow: hidden;
}

.login-brand {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-bottom: 20px;
}

.login-brand__logo {
  width: 70px;
  height: 70px;
  line-height: 70px;
  text-align: center;
  border-radius: 18px;
  background: linear-gradient(155deg, #68b0ff 0%, #2f8cff 60%, #1f6fe0 100%);
  color: #ffffff;
  font-size: 30px;
  font-weight: 600;
  margin-bottom: 14px;
  box-shadow: 0 14px 28px rgba(47, 140, 255, 0.3), 0 1px 0 rgba(255, 255, 255, 0.4) inset;
}

.login-brand__title {
  font-size: 22px;
  font-weight: 600;
  color: #1f2630;
  margin-bottom: 6px;
}

.login-brand__sub {
  font-size: 12px;
  font-weight: 400;
  color: #8590a0;
}

.login-card {
  padding: 22px 18px 24px;
  background: $bg-card;
  border-radius: 16px;
  border: 1px solid $border;
  box-shadow: $shadow;
  box-sizing: border-box;
  backdrop-filter: blur(2px);
}

.login-field {
  margin-bottom: 18px;
}

.login-field:last-of-type {
  margin-bottom: 22px;
}

.login-field__label {
  display: block;
  font-size: 14px;
  font-weight: 500;
  color: $text-main;
  margin-bottom: 8px;
}

.login-field__input {
  min-height: 48px;
  padding: 0 14px;
  display: flex;
  flex-direction: row;
  align-items: center;
  background: #fbfcff;
  border-radius: 12px;
  border: 1px solid #e6ebf2;
  box-sizing: border-box;
  transition: all 0.2s ease;
}

.login-field__input:focus-within {
  border-color: rgba(47, 140, 255, 0.42);
  background: #ffffff;
  box-shadow: 0 0 0 3px rgba(47, 140, 255, 0.12);
}

.login-field__native {
  flex: 1;
  width: 100%;
  height: 48px;
  min-height: 48px;
  line-height: 48px;
  font-size: 15px;
  font-weight: 400;
  color: $text-main;
  background: transparent;
  border: none;
  outline: none;
}

.login-submit {
  height: 50px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: linear-gradient(180deg, #5fb0ff 0%, #2f8cff 46%, #1f6fe0 100%);
  box-shadow: 0 10px 20px rgba(47, 140, 255, 0.3), 0 1px 0 rgba(255, 255, 255, 0.22) inset;
  border: 1px solid rgba(255, 255, 255, 0.2);
}

.login-submit--active {
  opacity: 0.9;
  transform: translateY(1px);
}

.login-submit__text {
  font-size: 16px;
  font-weight: 600;
  color: #ffffff;
  letter-spacing: 1px;
}

</style>

<style lang="scss">
.login-placeholder {
  color: #8b8b8b;
  font-size: 14px;
}
</style>
