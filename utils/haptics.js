let lastVibrateAt = 0

function canVibrateNow(gapMs = 40) {
  const now = Date.now()
  if (now - lastVibrateAt < gapMs) return false
  lastVibrateAt = now
  return true
}

function safeVibrateShort(type = 'light') {
  if (!canVibrateNow()) return
  try {
    // 微信小程序支持 type: light/medium/heavy；App 端会忽略不支持的参数
    uni.vibrateShort({ type })
  } catch (e) {
    try {
      uni.vibrateShort()
    } catch (err) {}
  }
}

export function vibrateLight() {
  safeVibrateShort('light')
}

export function vibrateMedium() {
  safeVibrateShort('medium')
}

export function vibrateHeavy() {
  safeVibrateShort('heavy')
}

