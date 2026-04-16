<template>
  <view class="app-shell">
    <AuthLogin v-if="!loggedIn" @success="onLoginSuccess" />
    <view v-else class="page-root">
      <view class="nav-bar" :style="{ paddingTop: statusBarPx + 'px' }">
        <view class="nav-bar__inner">
          <text class="nav-bar__menu" @tap="openDrawer">☰</text>
          <view class="nav-bar__center">
            <text class="nav-bar__title">大众点评店铺AI智能分析</text>
            <text class="nav-bar__sub">内容由 AI 生成</text>
          </view>
          <view class="nav-bar__menu nav-bar__action" @tap="createConversation">
            <image
              class="nav-bar__action-plus"
              src="/static/icons/plus-circle.svg"
              mode="aspectFit"
            />
          </view>
        </view>
      </view>
      <view class="nav-spacer" :style="{ height: statusBarPx + 48 + 'px' }" />

      <view class="chat-body">
        <scroll-view
          class="msg-list"
          :style="{ bottom: scrollAreaBottomPx + 'px' }"
          scroll-y
          :scroll-with-animation="scrollWithAnimation"
          :scroll-into-view="scrollIntoView"
          :scroll-top="scrollTop"
          :enable-back-to-top="true"
          :upper-threshold="60"
          :lower-threshold="60"
          @scroll="onMsgScroll"
          @scrolltoupper="onMsgScrollToUpper"
          @scrolltolower="onMsgScrollToLower"
        >
          <view
            v-for="item in messages"
            :key="item.id"
            :id="'msg-' + item.id"
            class="msg-item"
            :class="'msg-item--' + item.role"
          >
            <view class="bubble" :class="'bubble--' + item.role">
              <rich-text
                class="bubble__text"
                :class="'bubble__text--' + item.role"
                :nodes="renderMarkdown(item.text)"
              />
              <ChatCharts
                v-if="item.role === 'assistant' && item.chartData"
                :payload="item.chartData"
              />
              <view
                v-if="item.role === 'assistant' && item.streaming"
                class="typing-dots"
              >
                <text v-if="!(item.text || '').trim()" class="typing-dots__label"
                  >正在思考中</text
                >
                <text class="typing-dots__dot typing-dots__dot--1" />
                <text class="typing-dots__dot typing-dots__dot--2" />
                <text class="typing-dots__dot typing-dots__dot--3" />
              </view>
            </view>
          </view>
          <view v-if="showQuickCard" class="quick-card">
            <text class="quick-card__title">聊聊新话题</text>
            <view class="quick-card__row">
              <view
                v-for="(q, i) in quickQuestions"
                :key="i"
                class="quick-chip"
                hover-class="quick-chip--active"
                :hover-stay-time="120"
                @tap="onQuickAsk(q)"
              >
                <text class="quick-chip__text">{{ q }}</text>
              </view>
            </view>
          </view>
          <view class="msg-list__pad" />
          <view id="scroll-bottom-anchor" class="scroll-bottom-anchor" />
        </scroll-view>

        <view
          v-if="showBackToBottom"
          class="back-bottom"
          :style="{ bottom: backToBottomOffsetPx + 'px' }"
          hover-class="back-bottom--active"
          :hover-stay-time="80"
          @tap="onBackToBottom"
        >
          <text class="back-bottom__icon">↓</text>
        </view>

        <view
          class="composer"
          :style="{
            bottom: keyboardLiftPx + 'px',
            paddingBottom:
              baseBottomPadding + (isIOS ? safeBottomPx : 0) + 'px',
          }"
        >
          <view class="composer__row">
            <view class="composer-pill">
              <input
                class="pill-input"
                type="text"
                confirm-type="send"
                :value="inputText"
                placeholder="请输入消息，回车发送…"
                placeholder-class="composer-placeholder"
                :adjust-position="inputAdjustPosition"
                @input="onInputChange"
                @focus="onComposerFocus"
                @blur="onComposerBlur"
                @confirm="onSend"
              />

              <view class="pill-actions">
                <view
                  class="pill-btn pill-btn--primary"
                  :class="{ 'pill-btn--disabled': !canSend }"
                  hover-class="pill-btn--primary-active"
                  :hover-stay-time="80"
                  @tap="canSend ? onSend() : null"
                >
                  <image
                    class="pill-icon pill-icon--send"
                    src="/static/icons/arrow-up.svg"
                    mode="aspectFit"
                  />
                </view>
              </view>
            </view>
          </view>
        </view>
      </view>

      <view v-if="drawerVisible" class="drawer-mask" @tap="closeDrawer" />
      <view
        class="drawer"
        :class="{ 'drawer--show': drawerVisible }"
        :style="{ paddingTop: statusBarPx + 10 + 'px' }"
        @tap.stop
      >
        <view class="drawer-head">
          <text class="drawer-head__title">历史对话</text>
          <text class="drawer-head__desc"
            >共 {{ visibleConversationList.length }} 条</text
          >
        </view>

        <scroll-view class="drawer-list" scroll-y>
          <view
            v-for="item in visibleConversationList"
            :key="item.id"
            class="drawer-item"
            :class="{
              'drawer-item--active': item.id === currentConversationId,
            }"
            @tap="switchConversation(item.id)"
            @longpress="onConversationLongPress(item.id)"
          >
            <view class="drawer-item__main">
              <text class="drawer-item__title">{{ item.title }}</text>
            </view>
          </view>
        </scroll-view>

        <view class="drawer-tool-card" @tap="openShopPanel">
          <view class="drawer-tool-card__left">
            <text class="drawer-tool-card__title">店铺信息与评论预览</text>
            <text class="drawer-tool-card__desc"
              >查看当前店铺基础信息和最新评论</text
            >
          </view>
          <text class="drawer-tool-card__arrow">›</text>
        </view>

        <view
          class="drawer-user drawer-user--bottom"
          :style="{
            paddingBottom:
              baseBottomPadding + (isIOS ? safeBottomPx : 0) + 'px',
          }"
        >
          <view class="drawer-user__left" @tap="onAvatarTap">
            <view class="drawer-user__avatar">U</view>
            <view class="drawer-user__meta">
              <text class="drawer-user__name">{{ userInfo.name }}</text>
              <text class="drawer-user__id">ID: {{ userInfo.id }}</text>
              <text class="drawer-user__id">{{ userInfo.email }}</text>
            </view>
          </view>
          <text class="drawer-user__more" @tap="onAvatarTap">⋯</text>
        </view>
      </view>

      <view
        v-if="renameDialogVisible"
        class="rename-mask"
        @tap="closeRenameDialog"
      >
        <view class="rename-card" @tap.stop>
          <text class="rename-title">重命名对话</text>
          <view class="rename-input">
            <input
              class="rename-input__native"
              type="text"
              :value="renameInput"
              placeholder="请输入对话名称"
              placeholder-class="composer-placeholder"
              @input="(e) => (renameInput = e.detail.value || '')"
              @confirm="confirmRename"
            />
          </view>
          <view class="rename-actions">
            <view
              class="rename-btn"
              hover-class="pill-btn--active"
              :hover-stay-time="80"
              @tap="closeRenameDialog"
            >
              <text class="rename-btn__text">取消</text>
            </view>
            <view
              class="rename-btn rename-btn--primary"
              hover-class="pill-btn--primary-active"
              :hover-stay-time="80"
              @tap="confirmRename"
            >
              <text class="rename-btn__text">确定</text>
            </view>
          </view>
        </view>
      </view>
      <ActionSheet
        v-model="actionSheetVisible"
        :title="actionSheetTitle"
        :groups="actionSheetGroups"
        cancel-text="取消"
        @select="onActionSheetSelect"
      />
      <ShopPanel v-model="shopPanelVisible" @auth-expired="onAuthExpired" />
    </view>
  </view>
</template>

<script setup>
import { ref, nextTick, onMounted, onBeforeUnmount, computed } from 'vue'
import { onShow } from '@dcloudio/uni-app'
import { getLoginToken, clearLoginToken } from '../../utils/auth.js'
import AuthLogin from '../../components/auth-login/auth-login.vue'
import ActionSheet from '../../components/action-sheet/action-sheet.vue'
import ShopPanel from '../../components/shop-panel/shop-panel.vue'
import ChatCharts from '../../components/chat-charts/chat-charts.vue'
import {
  streamChatApi,
  getChatSessionsApi,
  getChatSessionHistoryApi,
  getQuickQuestionsApi,
  deleteChatSessionApi
} from '../../api/chat.js'
import { getMeApi } from '../../api/auth.js'
import { vibrateLight, vibrateMedium } from '../../utils/haptics.js'

const defaultQuickQuestions = [
  '资讯：美伊停火带动 A 股三大指数高开高走',
  '如何快速清空当前对话记录？',
  'Java 后端开发的最新趋势是什么？',
  '开网吧的成本大概是多少？'
]
const quickQuestions = ref([...defaultQuickQuestions])

const userInfo = ref({
  name: '商家用户',
  id: 'M20260408',
  email: ''
})
const shopPanelVisible = ref(false)

const createSessionId = () => `s_${Date.now()}_${Math.random().toString(16).slice(2, 10)}`

/** 是否已登录：与本地 token 同步，不跳转页面 */
const loggedIn = ref(!!getLoginToken())
const drawerVisible = ref(false)
const currentConversationId = ref('c1')

const onLoginSuccess = () => {
  loggedIn.value = true
  drawerVisible.value = false
  fetchQuickQuestions()
  fetchCurrentUser()
  refreshSessions()
  nextTick(() => {
    requestScrollToBottom('send')
  })
}

const fetchQuickQuestions = async () => {
  if (!loggedIn.value) {
    quickQuestions.value = [...defaultQuickQuestions]
    return
  }
  try {
    const items = await getQuickQuestionsApi()
    quickQuestions.value = items.length ? items.map((x) => x.text) : [...defaultQuickQuestions]
  } catch (e) {
    const code = e && e.statusCode
    if (code !== 401) {
      quickQuestions.value = [...defaultQuickQuestions]
    }
  }
}

const fetchCurrentUser = async () => {
  if (!loggedIn.value) return
  try {
    const data = await getMeApi()
    userInfo.value = {
      name: data && data.username ? data.username : '商家用户',
      id: data && (data.id || data.id === 0) ? String(data.id) : '-',
      email: data && data.email ? data.email : ''
    }
  } catch (e) {
    const code = e && e.statusCode
    if (code === 401) {
      clearLoginToken()
      loggedIn.value = false
      drawerVisible.value = false
      sessionsInitedOnce = false
      uni.showToast({ title: '登录已过期，请重新登录', icon: 'none' })
    }
  }
}

const statusBarPx = ref(20)
const safeBottomPx = ref(0)
const isIOS = ref(false)
const baseBottomPadding = 10
const inputAdjustPosition = ref(false)
const inputText = ref('')
const scrollIntoView = ref('')
const scrollTop = ref(0)
const isStreaming = ref(false)
const canSend = computed(() => !isStreaming.value && !!(inputText.value || '').trim())
/** 以当前消息列表为准同步 isStreaming，避免切换会话/刷新历史后轮询找不到消息导致全局锁卡住 */
const reconcileStreamingState = () => {
  isStreaming.value = messages.value.some((m) => m && m.streaming === true)
}

const keyboardHeightPx = ref(0)
const enableSmoothKeyboardLift = ref(false)
const keyboardLiftPx = computed(() => (enableSmoothKeyboardLift.value ? keyboardHeightPx.value : 0))
/** 与底部输入条占位一致：上内边距 + 输入条 + 下内边距 + iOS 底部安全区 */
const composerReservePx = computed(() => {
  return 10 + 50 + 10 + (isIOS.value ? safeBottomPx.value : 0)
})
/** scroll-view 底边距 = 输入区高度 + 键盘抬起（与 fixed composer 对齐） */
const scrollAreaBottomPx = computed(() => composerReservePx.value + keyboardLiftPx.value)
/** 「回到底部」悬浮在输入区上方 */
const backToBottomOffsetPx = computed(() => scrollAreaBottomPx.value + 12)
let offKeyboardHeightChange = null

const showBackToBottom = ref(false)
const atBottom = ref(true)
const scrollWithAnimation = ref(false)
const lastMsgScrollTop = ref(0)
const currentMsgScrollTop = ref(0)
const msgListViewportHeight = ref(0)
const DEBUG_SCROLL_BOTTOM = false
let streamScrollTimer = null
/** 流式跟底用节流（防抖会在逐字输出时被不断重置，导致几乎不滚） */
let streamFollowThrottleTimer = null
let streamFollowLastScrollAt = 0
const STREAM_FOLLOW_THROTTLE_MS = 16
let manualSmoothTimer = null
let lastKeyboardHeight = 0
let manualLockUntil = 0
/** 程序化滚底后的一小段时间内，忽略 @scroll 里对「回到底部」按钮的误判（避免与 scroll-top 动画打架） */
let programmaticScrollUntil = 0
let scrollScheduled = false
let pendingMode = ''

/** 足够大，由 scroll-view 内部钳制到真实最大 scrollTop，避免 rect 计算误差 */
const SCROLL_TOP_MAX = 2147483000

const modePriority = {
  auto: 1,
  keyboard: 2,
  focus: 2,
  send: 3,
  switch: 3,
  manual: 4
}

const inManualLock = () => Date.now() < manualLockUntil
/** 流式跟底：手动锁（如「回到底部」后）不应拦截 AI 持续滚到底 */
const streamFollowBypassesManualLock = (mode) => isStreaming.value && mode === 'send'

const escapeHtml = (str) =>
  String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;')

const renderInlineMarkdown = (str) => {
  return String(str || '')
    .replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, '<a href="$2">$1</a>')
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^*]+)\*/g, '<em>$1</em>')
}

const renderMarkdown = (text) => {
  const src = String(text || '').replace(/\r\n/g, '\n')
  if (!src.trim()) return ''
  const lines = src.split('\n')
  const out = []
  let inCode = false
  let inUl = false
  let inOl = false

  const closeLists = () => {
    if (inUl) {
      out.push('</ul>')
      inUl = false
    }
    if (inOl) {
      out.push('</ol>')
      inOl = false
    }
  }

  for (const rawLine of lines) {
    const line = rawLine || ''
    const trim = line.trim()

    if (/^```/.test(trim)) {
      closeLists()
      if (!inCode) {
        inCode = true
        out.push('<pre><code>')
      } else {
        inCode = false
        out.push('</code></pre>')
      }
      continue
    }

    if (inCode) {
      out.push(`${escapeHtml(line)}\n`)
      continue
    }

    if (!trim) {
      closeLists()
      out.push('<br/>')
      continue
    }

    const heading = trim.match(/^(#{1,6})\s+(.+)$/)
    if (heading) {
      closeLists()
      const lv = heading[1].length
      const inner = renderInlineMarkdown(escapeHtml(heading[2]))
      out.push(`<h${lv}>${inner}</h${lv}>`)
      continue
    }

    const ul = trim.match(/^[-*]\s+(.+)$/)
    if (ul) {
      if (!inUl) {
        closeLists()
        inUl = true
        out.push('<ul>')
      }
      out.push(`<li>${renderInlineMarkdown(escapeHtml(ul[1]))}</li>`)
      continue
    }

    const ol = trim.match(/^\d+\.\s+(.+)$/)
    if (ol) {
      if (!inOl) {
        closeLists()
        inOl = true
        out.push('<ol>')
      }
      out.push(`<li>${renderInlineMarkdown(escapeHtml(ol[1]))}</li>`)
      continue
    }

    closeLists()
    out.push(`<p>${renderInlineMarkdown(escapeHtml(trim))}</p>`)
  }

  closeLists()
  if (inCode) out.push('</code></pre>')
  return out.join('')
}

/** scroll-view 在部分端上 scrollTop 与当前值相同时不会滚动，需先 bump 再设回目标值 */
const applyScrollTopValue = (raw, lockMs = 220) => {
  const target = Math.max(0, Math.round(Number(raw) || 0))
  const cur = Math.round(Number(scrollTop.value) || 0)
  programmaticScrollUntil = Date.now() + lockMs
  scrollIntoView.value = ''
  if (cur === target) {
    const bump = target > 0 ? target - 1 : 1
    scrollTop.value = bump
    nextTick(() => {
      scrollTop.value = target
      currentMsgScrollTop.value = target
    })
  } else {
    scrollTop.value = target
    currentMsgScrollTop.value = target
  }
}

const measureMsgListViewport = () => {
  uni
    .createSelectorQuery()
    .select('.msg-list')
    .boundingClientRect((rect) => {
      if (rect && typeof rect.height === 'number' && rect.height > 0) {
        msgListViewportHeight.value = rect.height
      }
    })
    .exec()
}

const onInputChange = (e) => {
  inputText.value = e.detail.value || ''
}

// clear button removed

const messages = ref([])
const conversationList = ref([
  {
    id: 'c1',
    sessionId: createSessionId(),
    title: '新对话',
    pinned: true,
    quickVisible: true,
    updatedAt: Date.now(),
    messages: []
  }
])

let sessionsLoading = false
let sessionsInitedOnce = false
const HISTORY_PAGE_SIZE = 10
const historyPageBySession = {}
const historyHasMoreBySession = {}
const historyLoadingMore = ref(false)

const openShopPanel = () => {
  vibrateLight()
  shopPanelVisible.value = true
}

const onAuthExpired = () => {
  clearLoginToken()
  loggedIn.value = false
  drawerVisible.value = false
  shopPanelVisible.value = false
  sessionsInitedOnce = false
  uni.showToast({ title: '登录已过期，请重新登录', icon: 'none' })
}

const refreshSessions = async (opts = {}) => {
  const preserveCurrent = !!(opts && opts.preserveCurrent)
  if (!loggedIn.value) return
  if (sessionsLoading) return
  sessionsLoading = true
  try {
    const sessions = await getChatSessionsApi()
    if (!Array.isArray(sessions) || !sessions.length) return
    const mapped = sessions.map((s, idx) => ({
      id: s.session_id || `srv_${idx}_${Date.now()}`,
      sessionId: s.session_id || createSessionId(),
      title: (s.last_message_preview || '新对话').slice(0, 20),
      pinned: false,
      quickVisible: false,
      updatedAt: s.last_message_at ? new Date(s.last_message_at).getTime() : Date.now(),
      messages: []
    }))
    conversationList.value = mapped
    // 默认选中最新一条；若要求保留当前选中且仍存在，则保持不变
    let selected = mapped[0]
    if (preserveCurrent && currentConversationId.value) {
      const keep = mapped.find((it) => it.id === currentConversationId.value)
      if (keep) selected = keep
    }
    currentConversationId.value = selected.id
    if (selected.sessionId) {
      try {
        const historyResp = await getChatSessionHistoryApi(selected.sessionId, {
          page: 1,
          page_size: HISTORY_PAGE_SIZE
        })
        const items = (historyResp && historyResp.items) || []
        historyPageBySession[selected.sessionId] = Number(historyResp.page || 1) || 1
        historyHasMoreBySession[selected.sessionId] = !!historyResp.has_more
        messages.value = items.map((x, idx) => mapHistoryRecord(selected.sessionId, x, idx))
        selected.messages = cloneMessages(messages.value)
      } catch (e) {
        messages.value = cloneMessages(selected.messages || [])
      }
    } else {
      messages.value = cloneMessages(selected.messages || [])
    }
    sortConversations()
    reconcileStreamingState()
    nextTick(() => {
      requestScrollToBottom('switch')
    })
    sessionsInitedOnce = true
  } catch (e) {
  } finally {
    sessionsLoading = false
  }
}

const cloneMessages = (list) =>
  list.map((item) => {
    const copy = { ...item }
    if (item.chartData != null && typeof item.chartData === 'object') {
      try {
        copy.chartData = JSON.parse(JSON.stringify(item.chartData))
      } catch (e) {
        copy.chartData = item.chartData
      }
    } else {
      copy.chartData = item.chartData != null ? item.chartData : null
    }
    return copy
  })

const mapHistoryRecord = (sessionId, x, idx) => ({
  id: `h_${sessionId}_${x.id || idx}_${Date.now()}_${idx}`,
  role: x.role === 'assistant' ? 'assistant' : 'user',
  text: x.content || '',
  chartData:
    x.chart_data != null && typeof x.chart_data === 'object'
      ? JSON.parse(JSON.stringify(x.chart_data))
      : null
})

const getCurrentConversation = () => {
  return conversationList.value.find((item) => item.id === currentConversationId.value) || null
}

const showQuickCard = computed(() => {
  const current = getCurrentConversation()
  if (!current) return false
  return current.quickVisible !== false
})

const visibleConversationList = computed(() =>
  conversationList.value.filter((item) => !item.transient)
)

const sortConversations = () => {
  // 保持当前列表顺序，不做前端重排
}

const syncConversation = () => {
  const current = getCurrentConversation()
  if (!current) return
  current.messages = cloneMessages(messages.value)
  current.updatedAt = Date.now()
  if (current.title === '新对话') {
    const firstUserMsg = messages.value.find((item) => item.role === 'user')
    if (firstUserMsg) {
      current.title = firstUserMsg.text.slice(0, 12)
    }
  }
  sortConversations()
}

const formatConversationTime = (ts) => {
  const d = new Date(ts)
  const h = `${d.getHours()}`.padStart(2, '0')
  const m = `${d.getMinutes()}`.padStart(2, '0')
  return `${h}:${m}`
}

const openDrawer = () => {
  vibrateLight()
  drawerVisible.value = true
}

const closeDrawer = () => {
  drawerVisible.value = false
}

const actionSheetVisible = ref(false)
const actionSheetTitle = ref('')
const actionSheetGroups = ref([])
const actionSheetContext = ref('')
const actionSheetTargetId = ref('')

const openActionSheet = (payload) => {
  actionSheetTitle.value = payload.title || ''
  actionSheetGroups.value = payload.groups || []
  actionSheetContext.value = payload.context || ''
  actionSheetTargetId.value = payload.targetId || ''
  actionSheetVisible.value = true
}

const onActionSheetSelect = (item) => {
  const key = item && item.key
  if (actionSheetContext.value === 'user') {
    if (key === 'logout') onLogout()
    return
  }
  if (actionSheetContext.value === 'conv') {
    const id = actionSheetTargetId.value
    if (!id) return
    if (key === 'rename') openRenameDialog(id)
    if (key === 'delete') {
      vibrateMedium()
      uni.showModal({
        title: '提示',
        content: '确定删除该对话？',
        success(r) {
          if (r.confirm) deleteConversation(id)
        }
      })
    }
  }
}

const onAvatarTap = () => {
  vibrateLight()
  openActionSheet({
    title: '',
    context: 'user',
    groups: [[{ key: 'logout', label: '退出登录', danger: true }]]
  })
}

const switchConversation = async (id) => {
  vibrateLight()
  syncConversation()
  const target = conversationList.value.find((item) => item.id === id)
  if (!target) return
  currentConversationId.value = id
  if (target.sessionId) {
    try {
      const historyResp = await getChatSessionHistoryApi(target.sessionId, {
        page: 1,
        page_size: HISTORY_PAGE_SIZE
      })
      const items = (historyResp && historyResp.items) || []
      historyPageBySession[target.sessionId] = Number(historyResp.page || 1) || 1
      historyHasMoreBySession[target.sessionId] = !!historyResp.has_more
      messages.value = items.map((x, idx) => mapHistoryRecord(target.sessionId, x, idx))
      target.messages = cloneMessages(messages.value)
    } catch (e) {
      messages.value = cloneMessages(target.messages)
    }
  } else {
    messages.value = cloneMessages(target.messages)
  }
  reconcileStreamingState()
  closeDrawer()
  requestScrollToBottom('switch')
}

const createConversation = () => {
  vibrateLight()
  syncConversation()
  // 仅保留一个“未发送”的临时新对话，避免历史列表污染
  conversationList.value = conversationList.value.filter((item) => !item.transient)
  const id = `c${Date.now()}`
  conversationList.value.unshift({
    id,
    sessionId: createSessionId(),
    title: '新对话',
    pinned: false,
    transient: true,
    quickVisible: true,
    updatedAt: Date.now(),
    messages: []
  })
  sortConversations()
  currentConversationId.value = id
  messages.value = []
  reconcileStreamingState()
  inputText.value = ''
  // 新对话默认在底部，回到底部按钮不应出现
  showBackToBottom.value = false
  atBottom.value = true
  lastMsgScrollTop.value = 0
  currentMsgScrollTop.value = 0
  scrollTop.value = 0
  scrollIntoView.value = ''
  closeDrawer()
}

const deleteConversationLocal = (id) => {
  vibrateMedium()
  if (conversationList.value.length === 1) {
    const only = conversationList.value[0]
    only.title = '新对话'
    only.quickVisible = true
    only.updatedAt = Date.now()
    only.messages = []
    currentConversationId.value = only.id
    messages.value = []
    reconcileStreamingState()
    return
  }
  const idx = conversationList.value.findIndex((item) => item.id === id)
  if (idx < 0) return
  const isCurrent = conversationList.value[idx].id === currentConversationId.value
  conversationList.value.splice(idx, 1)
  sortConversations()
  if (isCurrent) {
    const next = conversationList.value[0]
    currentConversationId.value = next.id
    messages.value = cloneMessages(next.messages)
    reconcileStreamingState()
    requestScrollToBottom('switch')
  }
}

const deleteConversation = async (id) => {
  const target = conversationList.value.find((item) => item.id === id)
  if (!target) return
  const deletedIsCurrent = target.id === currentConversationId.value
  // 未发送的临时会话：仅本地删除
  if (target.transient || !target.sessionId) {
    deleteConversationLocal(id)
    return
  }
  try {
    await deleteChatSessionApi(target.sessionId)
    deleteConversationLocal(id)
    // 同步后端会话列表（后端会按最新状态返回）
    refreshSessions({ preserveCurrent: !deletedIsCurrent })
  } catch (e) {
    const code = e && e.statusCode
    if (code === 401) {
      clearLoginToken()
      drawerVisible.value = false
      loggedIn.value = false
      uni.showToast({ title: '登录已过期，请重新登录', icon: 'none' })
      return
    }
    const detail = (e && e.data && (e.data.detail || e.data.message)) || ''
    const msg = detail || (code === 404 ? '会话不存在或无权限' : '删除失败，请稍后重试')
    uni.showToast({ title: String(msg).slice(0, 18), icon: 'none' })
  }
}

const renameDialogVisible = ref(false)
const renameTargetId = ref('')
const renameInput = ref('')

const openRenameDialog = (id) => {
  const item = conversationList.value.find((x) => x.id === id)
  if (!item) return
  renameTargetId.value = id
  renameInput.value = item.title
  renameDialogVisible.value = true
}

const closeRenameDialog = () => {
  renameDialogVisible.value = false
  renameTargetId.value = ''
  renameInput.value = ''
}

const confirmRename = () => {
  const id = renameTargetId.value
  const item = conversationList.value.find((x) => x.id === id)
  if (!item) return closeRenameDialog()
  const t = (renameInput.value || '').trim()
  if (!t) {
    uni.showToast({ title: '名称不能为空', icon: 'none' })
    return
  }
  item.title = t.slice(0, 20)
  item.updatedAt = Date.now()
  sortConversations()
  closeRenameDialog()
}

const onConversationLongPress = (id) => {
  const item = conversationList.value.find((x) => x.id === id)
  if (!item) return
  vibrateMedium()
  openActionSheet({
    title: '对话操作',
    context: 'conv',
    targetId: id,
    groups: [[{ key: 'rename', label: '重命名' }], [{ key: 'delete', label: '删除对话', danger: true }]],
  })
}

const runScrollToBottom = (mode) => {
  nextTick(() => {
    // 直接使用超大 scrollTop，让内核钳制到真实底部，避免 rect 计算误差
    applyScrollTopValue(SCROLL_TOP_MAX, mode === 'manual' ? 320 : 220)
    atBottom.value = true
    showBackToBottom.value = false
    if (mode === 'manual') {
      manualLockUntil = Date.now() + 620
    }
    scrollScheduled = false
    if (pendingMode) {
      const nextMode = pendingMode
      pendingMode = ''
      requestScrollToBottom(nextMode)
    }
    // 富文本高度晚于 scrollTop 生效时，用 scroll-into-view 再锚一次底（与超大 scrollTop 互补）
    if (mode === 'send' && isStreaming.value) {
      nextTick(() => {
        if (!isStreaming.value) return
        scrollIntoView.value = ''
        nextTick(() => {
          if (!isStreaming.value) return
          scrollIntoView.value = 'scroll-bottom-anchor'
          programmaticScrollUntil = Date.now() + 200
          atBottom.value = true
          showBackToBottom.value = false
        })
      })
    }
  })
}

const requestScrollToBottom = (mode = 'auto') => {
  if (mode !== 'manual' && inManualLock() && !streamFollowBypassesManualLock(mode)) return
  if (mode === 'auto' && !atBottom.value) return
  if (scrollScheduled) {
    const curr = modePriority[pendingMode] || 0
    const next = modePriority[mode] || 0
    if (next >= curr) pendingMode = mode
    return
  }
  scrollScheduled = true
  runScrollToBottom(mode)
}

const scrollToBottomDebounced = (mode = 'auto', delay = 64) => {
  if (inManualLock() && !streamFollowBypassesManualLock(mode)) return
  if (streamFollowBypassesManualLock(mode)) {
    const now = Date.now()
    const run = () => {
      streamFollowLastScrollAt = Date.now()
      streamFollowThrottleTimer = null
      requestScrollToBottom(mode)
    }
    if (now - streamFollowLastScrollAt >= STREAM_FOLLOW_THROTTLE_MS) {
      if (streamFollowThrottleTimer) {
        clearTimeout(streamFollowThrottleTimer)
        streamFollowThrottleTimer = null
      }
      run()
    } else if (!streamFollowThrottleTimer) {
      streamFollowThrottleTimer = setTimeout(
        run,
        STREAM_FOLLOW_THROTTLE_MS - (now - streamFollowLastScrollAt)
      )
    }
    return
  }
  if (streamFollowThrottleTimer) {
    clearTimeout(streamFollowThrottleTimer)
    streamFollowThrottleTimer = null
  }
  if (streamScrollTimer) clearTimeout(streamScrollTimer)
  streamScrollTimer = setTimeout(() => {
    requestScrollToBottom(mode)
    streamScrollTimer = null
  }, delay)
}

const onMsgScrollToLower = () => {
  atBottom.value = true
  showBackToBottom.value = false
  // 手动到底后关闭平滑动画，避免后续流式消息也用动画造成拖滞
  if (scrollWithAnimation.value) {
    scrollWithAnimation.value = false
  }
}

const onMsgScrollToUpper = async () => {
  const current = getCurrentConversation()
  if (!current || !current.sessionId) return
  if (historyLoadingMore.value) return
  if (!historyHasMoreBySession[current.sessionId]) return

  historyLoadingMore.value = true
  const firstVisibleId = messages.value[0] && messages.value[0].id
  try {
    const nextPage = (historyPageBySession[current.sessionId] || 1) + 1
    const historyResp = await getChatSessionHistoryApi(current.sessionId, {
      page: nextPage,
      page_size: HISTORY_PAGE_SIZE
    })
    const items = (historyResp && historyResp.items) || []
    if (items.length) {
      const older = items.map((x, idx) => mapHistoryRecord(current.sessionId, x, idx))
      messages.value = [...older, ...messages.value]
      syncConversation()
      if (firstVisibleId) {
        nextTick(() => {
          scrollIntoView.value = ''
          scrollIntoView.value = `msg-${firstVisibleId}`
        })
      }
    }
    historyPageBySession[current.sessionId] = Number(historyResp.page || nextPage) || nextPage
    historyHasMoreBySession[current.sessionId] = !!historyResp.has_more
  } catch (e) {
  } finally {
    historyLoadingMore.value = false
  }
}

const onMsgScroll = (e) => {
  const detail = (e && e.detail) || {}
  const top = detail.scrollTop || 0
  currentMsgScrollTop.value = top
  if (Date.now() < programmaticScrollUntil) {
    lastMsgScrollTop.value = top
    return
  }
  if (detail.scrollHeight && detail.scrollHeight > 0) {
    const viewport = msgListViewportHeight.value || 0
    const distanceToBottom = detail.scrollHeight - (top + viewport)
    const nearBottom = distanceToBottom <= 24
    if (nearBottom) {
      atBottom.value = true
      showBackToBottom.value = false
    } else if (top < lastMsgScrollTop.value - 8) {
      atBottom.value = false
      showBackToBottom.value = true
    }
  } else if (top < lastMsgScrollTop.value - 8) {
    atBottom.value = false
    showBackToBottom.value = true
  } else if (top <= 8) {
    atBottom.value = true
    showBackToBottom.value = false
  }
  lastMsgScrollTop.value = top
}

const onBackToBottom = () => {
  if (streamScrollTimer) clearTimeout(streamScrollTimer)
  streamScrollTimer = null
  if (streamFollowThrottleTimer) {
    clearTimeout(streamFollowThrottleTimer)
    streamFollowThrottleTimer = null
  }
  streamFollowLastScrollAt = 0
  if (manualSmoothTimer) clearTimeout(manualSmoothTimer)
  scrollScheduled = false
  pendingMode = ''
  manualLockUntil = 0
  // 仅“一键到底”使用动画，其它滚动保持即时，避免与流式更新打架
  scrollWithAnimation.value = true
  measureMsgListViewport()
  nextTick(() => {
    requestScrollToBottom('manual')
    // 动画结束后做一次无动画兜底，确保落在绝对底部
    manualSmoothTimer = setTimeout(() => {
      scrollWithAnimation.value = false
      scrollScheduled = false
      requestScrollToBottom('manual')
      manualSmoothTimer = null
    }, 260)
  })
}

const onComposerFocus = () => {
  // 键盘弹出不再自动回底
}

const onComposerBlur = () => {
  // no-op
}

const pushAssistant = (text) => {
  messages.value.push({
    id: 'a' + Date.now() + Math.random().toString(16).slice(2),
    role: 'assistant',
    text
  })
  syncConversation()
  requestScrollToBottom('send')
}

const createStreamingAssistantMessage = () => {
  const msg = {
    id: 'a' + Date.now() + Math.random().toString(16).slice(2),
    role: 'assistant',
    text: '',
    streaming: true,
    chartData: null,
    pendingChartData: null
  }
  messages.value.push(msg)
  syncConversation()
  return msg
}

let typingSyncTimer = null
let lastTypingSyncAt = 0
const TYPING_SYNC_GAP_MS = 120

const scheduleTypingSyncConversation = () => {
  const now = Date.now()
  if (now - lastTypingSyncAt >= TYPING_SYNC_GAP_MS) {
    lastTypingSyncAt = now
    syncConversation()
    return
  }
  if (typingSyncTimer) return
  const wait = TYPING_SYNC_GAP_MS - (now - lastTypingSyncAt)
  typingSyncTimer = setTimeout(() => {
    typingSyncTimer = null
    lastTypingSyncAt = Date.now()
    syncConversation()
  }, Math.max(16, wait))
}

const updateMessageTextById = (id, updater) => {
  const msg = messages.value.find((m) => m.id === id)
  if (!msg) return
  msg.text = updater(msg.text || '')
  // 流式逐字阶段改为节流同步，避免图表数据较大时每个字都触发重拷贝导致卡顿
  scheduleTypingSyncConversation()
  // AI 回复流式阶段持续跟随到底部
  scrollToBottomDebounced('send', 48)
}

const finishStreamingById = (id) => {
  if (typingTailTimers[id]) {
    clearTimeout(typingTailTimers[id])
    delete typingTailTimers[id]
  }
  if (typingSyncTimer) {
    clearTimeout(typingSyncTimer)
    typingSyncTimer = null
  }
  const msg = messages.value.find((m) => m.id === id)
  if (msg) {
    // 图表延后到文字流式结束后再展示，避免与打字机效果抢渲染
    if (msg.pendingChartData && !msg.chartData) {
      msg.chartData = msg.pendingChartData
    }
    msg.pendingChartData = null
    msg.streaming = false
    syncConversation()
  }
  reconcileStreamingState()
}

const failStreamingById = (id, errText) => {
  if (typingTailTimers[id]) {
    clearTimeout(typingTailTimers[id])
    delete typingTailTimers[id]
  }
  if (typingSyncTimer) {
    clearTimeout(typingSyncTimer)
    typingSyncTimer = null
  }
  const msg = messages.value.find((m) => m.id === id)
  const text = String(errText || '').trim() || '抱歉，服务暂时不可用，请稍后重试。'
  if (msg) {
    msg.text = text
    msg.streaming = false
    msg.pendingChartData = null
    syncConversation()
  }
  delete typingStateMap[id]
  reconcileStreamingState()
  requestScrollToBottom('send')
}

// 前端打字机渲染：即使后端一次性返回多段，也按逐字效果展示
const typingStateMap = {}
/** markTypingDone 后轮询收尾，避免 runTyping 竞态导致 streaming 一直为 true */
const typingTailTimers = {}
const TYPING_INTERVAL_MS = 24
const TYPING_TAIL_MAX = 80
const TYPING_TAIL_MS = 32

const ensureTypingState = (id) => {
  if (!typingStateMap[id]) {
    typingStateMap[id] = {
      queue: [],
      running: false,
      done: false
    }
  }
  return typingStateMap[id]
}

const runTyping = (id) => {
  const state = typingStateMap[id]
  if (!state || state.running) return
  state.running = true

  const step = () => {
    const s = typingStateMap[id]
    if (!s) return
    if (s.queue.length > 0) {
      const ch = s.queue.shift()
      updateMessageTextById(id, (prev) => prev + ch)
      setTimeout(step, TYPING_INTERVAL_MS)
      return
    }
    s.running = false
    if (s.done) {
      delete typingStateMap[id]
      finishStreamingById(id)
    }
  }

  step()
}

const enqueueTyping = (id, text) => {
  const raw = String(text || '')
  if (!raw) return
  const state = ensureTypingState(id)
  for (const ch of raw) {
    state.queue.push(ch)
  }
  runTyping(id)
}

const markTypingDone = (id) => {
  const state = ensureTypingState(id)
  state.done = true
  runTyping(id)
  if (typingTailTimers[id]) {
    clearTimeout(typingTailTimers[id])
    delete typingTailTimers[id]
  }
  let n = 0
  const poll = () => {
    typingTailTimers[id] = null
    n++
    const msg = messages.value.find((m) => m.id === id)
    if (!msg || !msg.streaming) {
      delete typingStateMap[id]
      reconcileStreamingState()
      return
    }
    const s = typingStateMap[id]
    if (!s) {
      finishStreamingById(id)
      return
    }
    const q = s.queue || []
    if (s.done && q.length === 0 && !s.running) {
      delete typingStateMap[id]
      finishStreamingById(id)
      return
    }
    if (n < TYPING_TAIL_MAX) {
      typingTailTimers[id] = setTimeout(poll, TYPING_TAIL_MS)
    } else {
      delete typingStateMap[id]
      finishStreamingById(id)
    }
  }
  typingTailTimers[id] = setTimeout(poll, 0)
}

const onSend = () => {
  if (isStreaming.value) {
    uni.showToast({ title: '正在生成回复…', icon: 'none' })
    return
  }
  const text = (inputText.value || '').trim()
  if (!text) {
    uni.showToast({ title: '请输入内容', icon: 'none' })
    return
  }
  messages.value.push({
    id: 'u' + Date.now(),
    role: 'user',
    text
  })
  const currentConv = getCurrentConversation()
  if (currentConv) {
    currentConv.quickVisible = false
  }
  syncConversation()
  inputText.value = ''
  requestScrollToBottom('send')

  isStreaming.value = true
  const streamMsg = createStreamingAssistantMessage()
  const currentConv2 = getCurrentConversation()
  if (!currentConv2) {
    finishStreamingById(streamMsg.id)
    return
  }
  if (!currentConv2.sessionId) currentConv2.sessionId = createSessionId()
  let streamFailed = false

  void (async () => {
    try {
      await streamChatApi({
        sessionId: currentConv2.sessionId,
        message: text,
        onChart: (evt) => {
          const msg = messages.value.find((m) => m.id === streamMsg.id)
          if (!msg) return
          const payload = evt && typeof evt === 'object' ? { ...evt } : {}
          delete payload.type
          // 本轮流式阶段先暂存图表，待文字结束后再显示
          if (msg.streaming) msg.pendingChartData = payload
          else msg.chartData = payload
          syncConversation()
          scrollToBottomDebounced('send', 48)
        },
        onToken: (chunk) => {
          enqueueTyping(streamMsg.id, chunk || '')
        },
        onDone: (full) => {
          if (streamFailed) {
            finishStreamingById(streamMsg.id)
            return
          }
          const msg = messages.value.find((m) => m.id === streamMsg.id)
          const state = typingStateMap[streamMsg.id]
          const hasQueued = !!(state && state.queue && state.queue.length)
          const hasShown = !!((msg && msg.text) || '').trim()
          if (full && !hasQueued && !hasShown) {
            enqueueTyping(streamMsg.id, full)
          }
          markTypingDone(streamMsg.id)
          refreshSessions()
        },
        onError: (msg) => {
          streamFailed = true
          const errorText = `抱歉，服务暂时不可用：${msg || '请稍后重试'}`
          failStreamingById(streamMsg.id, errorText)
          uni.showToast({
            title: '回复失败，请稍后重试',
            icon: 'none'
          })
        }
      })
    } finally {
      // HTTP 流已关闭：若未收到 done / 打字机竞态未收尾，强制走 markTypingDone 轮询
      if (!streamFailed) {
        markTypingDone(streamMsg.id)
      }
    }
  })()
}

const onQuickAsk = (q) => {
  inputText.value = q
  nextTick(() => {
    onSend()
  })
}

onShow(() => {
  loggedIn.value = !!getLoginToken()
  if (!loggedIn.value) {
    drawerVisible.value = false
    sessionsInitedOnce = false
  }
  if (loggedIn.value) {
    fetchQuickQuestions()
    fetchCurrentUser()
    if (!sessionsInitedOnce) {
      refreshSessions()
    }
    nextTick(() => {
      reconcileStreamingState()
      requestScrollToBottom('switch')
    })
  }
})

const onLogout = () => {
  vibrateMedium()
  uni.showModal({
    title: '提示',
    content: '确定退出登录？',
    success(res) {
      if (res.confirm) {
        clearLoginToken()
        drawerVisible.value = false
        loggedIn.value = false
      }
    }
  })
}

onMounted(() => {
  try {
    const sys = uni.getSystemInfoSync()
    statusBarPx.value = sys.statusBarHeight || 20
    const platform = sys && sys.platform
    isIOS.value = platform === 'ios'
    const insets = sys && sys.safeAreaInsets
    if (isIOS.value && insets && typeof insets.bottom === 'number') {
      safeBottomPx.value = insets.bottom
    } else {
      safeBottomPx.value = 0
    }
    // 小程序：关闭自动上推，改用我们自己的 keyboardLift（更稳定）
    inputAdjustPosition.value = false
    // App(H5/小程序)：用 onKeyboardHeightChange 让输入区贴住键盘上沿
    enableSmoothKeyboardLift.value =
      !!sys &&
      (sys.uniPlatform === 'app' || sys.uniPlatform === 'app-plus' || sys.uniPlatform === 'mp-weixin' || sys.uniPlatform === 'h5')
  } catch (e) {
    statusBarPx.value = 20
    safeBottomPx.value = 0
    isIOS.value = false
    inputAdjustPosition.value = false
    enableSmoothKeyboardLift.value = false
  }
  loggedIn.value = !!getLoginToken()
  if (loggedIn.value) {
    fetchQuickQuestions()
    fetchCurrentUser()
    if (!sessionsInitedOnce) {
      refreshSessions()
    }
    requestScrollToBottom('switch')
  }
  measureMsgListViewport()

  try {
    // 键盘弹出/收起时，让对话持续定位到底部
    offKeyboardHeightChange = uni.onKeyboardHeightChange((res) => {
      const h = (res && res.height) || 0
      if (Math.abs(h - lastKeyboardHeight) < 16) return
      lastKeyboardHeight = h
      keyboardHeightPx.value = h
      measureMsgListViewport()
      // 键盘弹出/收起仅更新高度，不触发自动回底
    })
  } catch (e) { }
})

onBeforeUnmount(() => {
  if (streamScrollTimer) {
    clearTimeout(streamScrollTimer)
    streamScrollTimer = null
  }
  if (streamFollowThrottleTimer) {
    clearTimeout(streamFollowThrottleTimer)
    streamFollowThrottleTimer = null
  }
  try {
    if (typeof offKeyboardHeightChange === 'function') offKeyboardHeightChange()
  } catch (e) { }
  offKeyboardHeightChange = null
})
</script>

<style lang="scss" scoped>
$primary: #2f8cff;
$bg-page: #f2f3f5;
$bg-card: #ffffff;
$text-main: #1f2329;
$text-sub: #8e96a3;
$border: #e8ebef;
$shadow-card: 0 1px 10px rgba(31, 35, 41, 0.06);

.app-shell {
  width: 100%;
  height: 100%;
  box-sizing: border-box;
}

.page-root {
  position: relative;
  height: 100%;
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  background: #ffffff;
  overflow: hidden;
}

.nav-bar {
  flex-shrink: 0;
  background: $bg-card;
  border-bottom: 1px solid #f1f2f4;
  position: fixed;
  left: 0;
  right: 0;
  top: 0;
  z-index: 25;
}

.nav-spacer {
  flex-shrink: 0;
}

.nav-bar__inner {
  height: 48px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 12px;
  box-sizing: border-box;
}

.nav-bar__menu {
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  text-align: center;
  font-size: 18px;
  color: #2a2a2a;
}

.nav-bar__menu--placeholder {
  visibility: hidden;
}

.nav-bar__action {
  border: none;
  border-radius: 0;
  background: transparent;
}

.nav-bar__action-plus {
  width: 18px;
  height: 18px;
  display: block;
}

.drawer-mask {
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
  left: 0;
  background: rgba(15, 20, 32, 0.42);
  backdrop-filter: blur(1px);
  z-index: 30;
}

.drawer {
  position: absolute;
  top: 0;
  left: 0;
  bottom: 0;
  width: 78%;
  max-width: 320px;
  background: linear-gradient(180deg, #ffffff 0%, #fbfcff 100%);
  border-right: 1px solid #edf1f7;
  z-index: 31;
  display: flex;
  flex-direction: column;
  transform: translateX(-100%);
  transition: transform 0.24s ease;
}

.drawer--show {
  transform: translateX(0);
}

.drawer-user {
  padding: calc(16px + env(safe-area-inset-top)) 14px 12px;
  display: flex;
  align-items: center;
  border-bottom: 1px solid #edf1f7;
  background: linear-gradient(180deg, #f6f9ff 0%, #ffffff 88%);
}

.drawer-user__avatar {
  width: 40px;
  height: 40px;
  border-radius: 20px;
  background: linear-gradient(145deg, #ddecff 0%, #cde2ff 100%);
  color: #2a74ff;
  font-size: 17px;
  font-weight: 600;
  display: flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 2px 8px rgba(47, 140, 255, 0.18);
}

.drawer-user__meta {
  margin-left: 10px;
  display: flex;
  flex-direction: column;
}

.drawer-user__name {
  font-size: 15px;
  color: $text-main;
  font-weight: 600;
}

.drawer-user__id {
  font-size: 12px;
  color: $text-sub;
  margin-top: 2px;
}

/* drawer-user__desc 迁移到 drawer-head__desc 后不再使用 */

.drawer-list {
  flex: 1;
  min-height: 0;
  padding: 10px 10px 10px;
  box-sizing: border-box;
}

.drawer-tool-card {
  margin: 0 12px 8px;
  padding: 12px;
  border-radius: 12px;
  border: 1px solid #edf1f7;
  background: #f8fbff;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.drawer-tool-card__left {
  flex: 1;
  min-width: 0;
}

.drawer-tool-card__title {
  font-size: 14px;
  font-weight: 600;
  color: #1f2329;
}

.drawer-tool-card__desc {
  margin-top: 4px;
  font-size: 12px;
  color: #8e96a3;
}

.drawer-tool-card__arrow {
  font-size: 18px;
  color: #9aa2ae;
  margin-left: 8px;
}

.drawer-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 12px;
  border-radius: 14px;
  margin-bottom: 8px;
  background: #ffffff;
  border: 1px solid #e9edf3;
  box-shadow: 0 6px 18px rgba(31, 35, 41, 0.05);
  transition: transform 0.12s ease, border-color 0.18s ease, background 0.18s ease;
  position: relative;
}

.drawer-item__pin {
  flex-shrink: 0;
  padding: 2px 7px;
  margin-right: 10px;
  border-radius: 999px;
  font-size: 11px;
  color: #2f8cff;
  background: rgba(47, 140, 255, 0.12);
  border: 1px solid rgba(47, 140, 255, 0.18);
}

.drawer-item--active {
  background: #f4f8ff;
  border-color: rgba(47, 140, 255, 0.42);
  box-shadow: none;
}

.drawer-item--active::before {
  content: '';
  position: absolute;
  left: 0;
  top: 10px;
  bottom: 10px;
  width: 3px;
  border-radius: 3px;
  background: #2f8cff;
}

.drawer-item__main {
  min-width: 0;
  display: flex;
  flex-direction: column;
}

.drawer-item__title {
  font-size: 14px;
  color: $text-main;
  font-weight: 600;
  max-width: 190px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.drawer-item__time {
  margin-top: 2px;
  font-size: 12px;
  color: $text-sub;
}

/* 删除/重命名/置顶通过长按弹窗操作，不在列表上显示按钮 */

.rename-mask {
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
  left: 0;
  background: rgba(15, 20, 32, 0.42);
  z-index: 40;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 0 18px;
  box-sizing: border-box;
}

.rename-card {
  width: 100%;
  max-width: 320px;
  background: #ffffff;
  border-radius: 14px;
  border: 1px solid #eef2f8;
  padding: 14px 14px 12px;
  box-sizing: border-box;
}

.rename-title {
  font-size: 15px;
  font-weight: 600;
  color: $text-main;
}

.rename-input {
  margin-top: 10px;
  height: 40px;
  border-radius: 12px;
  border: 1px solid #e6eaf0;
  background: #fbfcfe;
  padding: 0 12px;
  box-sizing: border-box;
  display: flex;
  align-items: center;
}

.rename-input__native {
  flex: 1;
  height: 40px;
  line-height: 40px;
  font-size: 14px;
  color: $text-main;
  background: transparent;
  border: none;
  outline: none;
}

.rename-actions {
  margin-top: 12px;
  display: flex;
  justify-content: flex-end;
  gap: 10px;
}

.rename-btn {
  height: 34px;
  padding: 0 12px;
  border-radius: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  border: 1px solid #e6eaf0;
  background: #ffffff;
}

.rename-btn--primary {
  background: #2f8cff;
  border-color: #2f8cff;
}

.rename-btn__text {
  font-size: 13px;
  color: #2d3238;
}

.rename-btn--primary .rename-btn__text {
  color: #ffffff;
}

.drawer-head {
  padding: 12px 14px 10px;
  border-bottom: 1px solid #edf1f7;
  background: transparent;
  display: flex;
  flex-direction: column;
}

.drawer-head__title {
  font-size: 15px;
  font-weight: 600;
  color: $text-main;
  line-height: 1.2;
}

.drawer-head__desc {
  margin-top: 6px;
  font-size: 12px;
  line-height: 1.2;
  color: #9aa2ae;
}

.drawer-user--bottom {
  padding: 10px 12px 10px;
  border-top: 1px solid #edf1f7;
  background: #ffffff;
  display: flex;
  flex-direction: row;
  align-items: center;
  justify-content: space-between;
}

.drawer-user__left {
  display: flex;
  flex-direction: row;
  align-items: center;
  min-width: 0;
}

.drawer-user__more {
  width: 34px;
  height: 34px;
  border-radius: 17px;
  border: 1px solid #eef2f8;
  background: #f7f9fc;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #8e96a3;
  font-size: 18px;
}

/* shop-panel 已拆到 components/shop-panel/shop-panel.vue */

.nav-bar__center {
  flex: 1;
  min-width: 0;
  align-items: center;
  justify-content: center;
  display: flex;
  flex-direction: column;
}

.nav-bar__title {
  font-size: 17px;
  font-weight: 600;
  color: #2a2a2a;
  line-height: 1.2;
}

.nav-bar__sub {
  margin-top: 2px;
  font-size: 11px;
  color: $text-sub;
}

.chat-body {
  position: relative;
  flex: 1;
  min-height: 0;
  width: 100%;
  box-sizing: border-box;
  background: #ffffff;
}

.quick-card {
  flex-shrink: 0;
  margin: 10px 12px 2px;
  padding: 10px 10px 12px;
  background: linear-gradient(180deg, #f8fbff 0%, #f4f7fd 100%);
  border: 1px solid rgba(22, 93, 255, 0.1);
  border-radius: 14px;
  box-shadow: 0 4px 14px rgba(22, 93, 255, 0.06);
  box-sizing: border-box;
}

.quick-card__title {
  display: block;
  text-align: left;
  font-size: 12px;
  font-weight: 600;
  color: #5f6b7c;
  letter-spacing: 0.02em;
  margin: 0 2px 8px;
}

.quick-card__row {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.quick-chip {
  display: flex;
  align-items: flex-start;
  min-height: 38px;
  padding: 10px 12px;
  background: linear-gradient(135deg, #ffffff 0%, #f7faff 100%);
  border-radius: 11px;
  border: 1px solid rgba(22, 93, 255, 0.11);
  box-shadow: 0 2px 8px rgba(31, 35, 41, 0.04);
  box-sizing: border-box;
  transition: all 0.18s ease;
}

.quick-chip--active {
  transform: translateY(1px);
  border-color: rgba(22, 93, 255, 0.26);
  background: linear-gradient(135deg, #f4f8ff 0%, #edf4ff 100%);
  box-shadow: 0 1px 5px rgba(22, 93, 255, 0.12);
}

.quick-chip__text {
  font-size: 15px;
  color: #1f2b3a;
  line-height: 1.45;
  white-space: normal;
  word-break: break-word;
}

.msg-list {
  position: absolute;
  left: 0;
  right: 0;
  top: 0;
  bottom: 86px;
  padding: 10px 12px 6px;
  box-sizing: border-box;
  background: #ffffff;
}

.msg-item {
  display: flex;
  width: 100%;
  margin-bottom: 12px;
}

.msg-item--assistant {
  justify-content: flex-start;
}

.msg-item--user {
  justify-content: flex-end;
}

.bubble {
  max-width: 75%;
  padding: 12px 14px;
  border-radius: 14px;
  box-sizing: border-box;
}

.bubble--assistant {
  background: #eceef2;
}

.bubble--user {
  background: linear-gradient(135deg, #36a3ff 0%, #2f8cff 70%);
  box-shadow: 0 4px 12px rgba(47, 140, 255, 0.22);
}

.bubble__text {
  font-size: 17px;
  font-weight: 400;
  line-height: 1.5;
  word-break: break-word;
  white-space: pre-wrap;
}

.bubble__text--assistant {
  color: $text-main;
}

.bubble__text--user {
  color: #ffffff;
}

.bubble__text :deep(p) {
  margin: 0;
}

.bubble__text :deep(h1),
.bubble__text :deep(h2),
.bubble__text :deep(h3),
.bubble__text :deep(h4),
.bubble__text :deep(h5),
.bubble__text :deep(h6) {
  margin: 4px 0;
  font-size: 17px;
  line-height: 1.4;
}

.bubble__text :deep(ul),
.bubble__text :deep(ol) {
  margin: 4px 0;
  padding-left: 20px;
}

.bubble__text :deep(li) {
  margin: 2px 0;
}

.bubble__text :deep(pre) {
  margin: 6px 0;
  padding: 8px;
  border-radius: 8px;
  background: rgba(16, 24, 40, 0.08);
  overflow-x: auto;
}

.bubble__text :deep(code) {
  padding: 1px 4px;
  border-radius: 4px;
  background: rgba(16, 24, 40, 0.08);
  font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;
  font-size: 13px;
}

.bubble__text :deep(a) {
  color: inherit;
  text-decoration: underline;
}

.typing-dots {
  display: flex;
  align-items: center;
  gap: 4px;
  margin-top: 6px;
  height: 10px;
}

.typing-dots__label {
  font-size: 12px;
  color: #8e96a3;
  margin-right: 4px;
}

.typing-dots__dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #9ca3af;
  opacity: 0.45;
  animation: typingDot 1s ease-in-out infinite;
}

.typing-dots__dot--1 {
  animation-delay: 0s;
}

.typing-dots__dot--2 {
  animation-delay: 0.18s;
}

.typing-dots__dot--3 {
  animation-delay: 0.36s;
}

@keyframes typingDot {
  0%,
  80%,
  100% {
    transform: translateY(0);
    opacity: 0.35;
  }
  40% {
    transform: translateY(-2px);
    opacity: 0.95;
  }
}

.msg-list__pad {
  height: 4px;
}

.scroll-bottom-anchor {
  height: 1px;
}

.back-bottom {
  position: fixed;
  left: 50%;
  transform: translateX(-50%);
  width: 40px;
  height: 40px;
  border-radius: 20px;
  background: rgba(255, 255, 255, 0.98);
  box-shadow: 0 10px 24px rgba(31, 35, 41, 0.16);
  border: 1px solid rgba(235, 238, 242, 0.9);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 30;
}

.back-bottom--active {
  background: #f6f8fb;
}

.back-bottom__icon {
  font-size: 18px;
  font-weight: 700;
  color: rgba(31, 35, 41, 0.72);
  line-height: 1;
}

.composer {
  position: fixed;
  left: 0;
  right: 0;
  bottom: 0;
  z-index: 20;
  padding: 10px 12px 10px;
  background: #ffffff;
  border-top: 1px solid #f0f1f3;
  box-sizing: border-box;
  transition: bottom 0.18s ease-out, padding-bottom 0.18s ease-out;
}

.composer__row {
  display: flex;
  flex-direction: row;
  align-items: center;
}

.composer-pill {
  position: relative;
  flex: 1;
  height: 50px;
  padding: 0 10px;
  border-radius: 26px;
  background: #ffffff;
  border: 1px solid #ebeef2;
  box-shadow: 0 10px 24px rgba(31, 35, 41, 0.1);
  display: flex;
  flex-direction: row;
  align-items: center;
  box-sizing: border-box;
}

.pill-input {
  flex: 1;
  height: 50px;
  line-height: 50px;
  font-size: 16px;
  font-weight: 400;
  color: $text-main;
  background: transparent;
  border: none;
  outline: none;
  padding: 0 6px;
  box-sizing: border-box;
}

.pill-actions {
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 10px;
  margin-right: 4px;
}

.pill-btn {
  width: 36px;
  height: 36px;
  border-radius: 18px;
  display: flex;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
  background: linear-gradient(135deg, #36a3ff 0%, #2f8cff 70%);
  box-shadow: 0 6px 14px rgba(47, 140, 255, 0.28);
}

.pill-btn--primary {
  background: linear-gradient(135deg, #36a3ff 0%, #2f8cff 70%);
}

.pill-btn--active,
.pill-btn--primary-active {
  opacity: 0.76;
}

.pill-btn--disabled {
  opacity: 0.45;
  box-shadow: none;
}

.pill-icon {
  width: 18px;
  height: 18px;
  display: block;
}

.pill-icon--send {
  margin-top: 0;
}

/* 清除 X 已移除 */
</style>

<style lang="scss">
.composer-placeholder {
  color: #9aa2ae;
  font-size: 16px;
  font-weight: 400;
}
</style>
