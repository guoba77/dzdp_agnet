<template>
  <view v-if="modelValue" class="shop-panel-mask" @tap="close">
    <view class="shop-panel" @tap.stop>
      <view class="shop-panel__head">
        <text class="shop-panel__title">我的店铺</text>
        <text class="shop-panel__close" @tap="close">×</text>
      </view>

      <view class="shop-panel__tabs">
        <view
          class="shop-tab"
          :class="{ 'shop-tab--active': tab === 'base' }"
          @tap="tab = 'base'"
        >
          <text class="shop-tab__text">基础信息</text>
        </view>
        <view
          class="shop-tab"
          :class="{ 'shop-tab--active': tab === 'comments' }"
          @tap="tab = 'comments'"
        >
          <text class="shop-tab__text">评论预览</text>
        </view>
      </view>

      <scroll-view
        class="shop-panel__body"
        scroll-y
        :lower-threshold="100"
        @scrolltolower="onScrollToLower"
      >
        <view v-if="tab === 'base'" class="shop-base">
          <view v-if="shopLoading" class="shop-panel__hint">加载中…</view>
          <view v-else-if="shopLoadError" class="shop-panel__error">{{ shopLoadError }}</view>
          <template v-else>
            <view class="shop-hero">
              <text class="shop-hero__name">{{ shopInfo.name }}</text>
              <view class="shop-hero__tags">
                <text v-if="shopInfo.categoryText && shopInfo.categoryText !== '-'" class="shop-tag shop-tag--muted"
                  >{{ shopInfo.categoryText }}</text
                >
                <text v-if="shopInfo.avgPriceText && shopInfo.avgPriceText !== '-'" class="shop-tag shop-tag--price"
                  >人均 ¥{{ shopInfo.avgPriceText }}</text
                >
              </view>
            </view>
            <view class="shop-row">
              <text class="shop-row__label">店铺名称</text>
              <text class="shop-row__value">{{ shopInfo.name }}</text>
            </view>
            <view class="shop-row">
              <text class="shop-row__label">品类</text>
              <text class="shop-row__value">{{ shopInfo.categoryText }}</text>
            </view>
            <view class="shop-row">
              <text class="shop-row__label">人均消费</text>
              <text class="shop-row__value">{{ shopInfo.avgPriceText }}</text>
            </view>
            <view class="shop-row shop-row--last">
              <text class="shop-row__label">地址</text>
              <text class="shop-row__value">{{ shopInfo.addressText }}</text>
            </view>
          </template>
        </view>

        <view v-else class="shop-comments">
          <text v-if="commentsLoading && !comments.length" class="shop-panel__hint"
            >评论加载中…</text
          >
          <text v-else-if="commentsLoadError" class="shop-panel__error">{{ commentsLoadError }}</text>
          <template v-else>
            <view class="shop-comments__header">
              <text class="shop-comments__meta">共 {{ commentsTotal }} 条评论</text>
              <text v-if="comments.length" class="shop-comments__meta shop-comments__meta--sub"
                >已加载 {{ comments.length }} 条</text
              >
            </view>
            <view v-if="!comments.length" class="shop-panel__hint shop-panel__hint--center">
              暂无评论
            </view>
            <view v-for="item in comments" :key="item.id" class="comment-item">
              <view class="comment-item__head">
                <text class="comment-item__user">{{ item.user }}</text>
                <view class="comment-item__score">
                  <text class="comment-item__score-num">{{ item.score }}</text>
                  <text class="comment-item__score-suffix">分</text>
                </view>
              </view>
              <text class="comment-item__time">{{ item.time }}</text>
              <text class="comment-item__content">{{ item.content }}</text>
            </view>
            <view
              v-if="comments.length && commentsHasMore"
              class="shop-comments__more"
              hover-class="shop-comments__more--active"
              :hover-stay-time="80"
              @tap="loadMore"
            >
              <text class="shop-comments__more-text">{{ commentsLoading ? '加载中…' : '加载更多' }}</text>
            </view>
            <view
              v-else-if="comments.length && !commentsHasMore"
              class="shop-panel__hint shop-panel__hint--center"
            >
              已加载全部
            </view>
          </template>
        </view>
      </scroll-view>
    </view>
  </view>
</template>

<script setup>
import { ref, watch, nextTick } from 'vue'
import { getMyShopApi, getMyShopCommentsApi } from '../../api/shop.js'

const props = defineProps({
  modelValue: { type: Boolean, default: false }
})
const emit = defineEmits(['update:modelValue', 'auth-expired'])

const tab = ref('base')

const shopLoading = ref(false)
const shopLoadError = ref('')
const shopInfo = ref({
  name: '-',
  idText: '-',
  userIdText: '-',
  categoryText: '-',
  avgPriceText: '-',
  selfShopText: '-',
  addressText: '-',
  latLngText: '-',
  createdAtText: '-'
})

const comments = ref([])
const commentsLoading = ref(false)
const commentsLoadError = ref('')
const commentsPage = ref(1)
const commentsPageSize = 20
const commentsTotal = ref(0)
const commentsHasMore = ref(false)
let loadMoreLockUntil = 0

const apiErrorDetail = (e) => {
  const d = e && e.data
  if (d && typeof d === 'object' && d.detail != null) return String(d.detail)
  if (typeof d === 'string') return d
  return '请求失败'
}

const decodeHtmlEntities = (raw) => {
  const text = String(raw || '')
  return text
    .replace(/&#(\d+);/g, (_, dec) => {
      const code = Number(dec)
      return Number.isFinite(code) ? String.fromCodePoint(code) : ''
    })
    .replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => {
      const code = Number.parseInt(hex, 16)
      return Number.isFinite(code) ? String.fromCodePoint(code) : ''
    })
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
}

const normalizeCommentText = (raw) => {
  return decodeHtmlEntities(raw)
    // 常见“对象占位符字符”（例如 ￼）会污染文本，直接去掉
    .replace(/\uFFFC/g, '')
    // 统一换行符
    .replace(/\r\n/g, '\n')
    .replace(/\r/g, '\n')
    // 清理不可见控制字符（保留换行和 tab）
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '')
    .trim()
}

const formatCommentTime = (raw) => {
  const src = String(raw || '').trim()
  if (!src) return ''
  const d = new Date(src)
  if (Number.isNaN(d.getTime())) return src
  const y = d.getFullYear()
  const m = `${d.getMonth() + 1}`.padStart(2, '0')
  const day = `${d.getDate()}`.padStart(2, '0')
  const h = `${d.getHours()}`.padStart(2, '0')
  const min = `${d.getMinutes()}`.padStart(2, '0')
  return `${y}-${m}-${day} ${h}:${min}`
}

const handleAuthError = (e) => {
  const code = e && e.statusCode
  if (code === 401) {
    emit('auth-expired')
    return true
  }
  return false
}

const mapShopFromApi = (data) => {
  if (!data) {
    shopInfo.value = {
      name: '-',
      idText: '-',
      userIdText: '-',
      categoryText: '-',
      avgPriceText: '-',
      selfShopText: '-',
      addressText: '-',
      latLngText: '-',
      createdAtText: '-'
    }
    return
  }
  shopInfo.value = {
    name: data.name || '-',
    idText: data.id != null ? String(data.id) : '-',
    userIdText: data.user_id != null ? String(data.user_id) : '-',
    categoryText: data.category || '-',
    avgPriceText: data.avg_price != null ? String(data.avg_price) : '-',
    selfShopText: data.is_self ? '是（本店）' : '否',
    addressText: data.address || '-',
    latLngText: data.lat != null && data.lng != null ? `${data.lat}, ${data.lng}` : '-',
    createdAtText: data.created_at || '-'
  }
}

const mapCommentsFromApi = (items) =>
  (items || []).map((row) => ({
    id: row.id,
    user: row.user_name || '匿名用户',
    score:
      row.overall_score != null && row.overall_score !== '' ? String(row.overall_score) : '-',
    content: normalizeCommentText(row.comment_text || ''),
    time: formatCommentTime(row.comment_time || row.created_at || '')
  }))

const applyCommentsPage = (data, append) => {
  const items = mapCommentsFromApi(data && data.items)
  if (append) comments.value = comments.value.concat(items)
  else comments.value = items

  const hasTotal = data && data.total != null && data.total !== ''
  const total = hasTotal ? Number(data.total) || 0 : 0
  const page = Math.max(1, Number((data && data.page) || 1) || 1)
  const ps = Math.min(200, Math.max(1, Number((data && data.page_size) || commentsPageSize) || 20))
  commentsTotal.value = total
  commentsPage.value = page
  commentsHasMore.value = hasTotal ? page * ps < total : items.length >= ps
}

const fetchShop = async () => {
  shopLoading.value = true
  shopLoadError.value = ''
  try {
    const data = await getMyShopApi()
    mapShopFromApi(data)
  } catch (e) {
    if (handleAuthError(e)) return
    mapShopFromApi(null)
    shopLoadError.value = apiErrorDetail(e)
  } finally {
    shopLoading.value = false
  }
}

const fetchCommentsPage = async (page, append) => {
  commentsLoading.value = true
  commentsLoadError.value = ''
  try {
    const data = await getMyShopCommentsApi({ page, page_size: commentsPageSize })
    applyCommentsPage(data, append)
  } catch (e) {
    if (handleAuthError(e)) return
    if (!append) comments.value = []
    commentsLoadError.value = apiErrorDetail(e)
  } finally {
    commentsLoading.value = false
  }
}

const loadMore = () => {
  if (!commentsHasMore.value || commentsLoading.value) return
  if (Date.now() < loadMoreLockUntil) return
  loadMoreLockUntil = Date.now() + 380
  fetchCommentsPage(commentsPage.value + 1, true)
}

const onScrollToLower = () => {
  if (tab.value !== 'comments') return
  loadMore()
}

const close = () => {
  emit('update:modelValue', false)
}

const resetAndLoad = () => {
  tab.value = 'base'
  loadMoreLockUntil = 0
  commentsPage.value = 1
  commentsTotal.value = 0
  commentsHasMore.value = false
  commentsLoadError.value = ''
  comments.value = []
  fetchShop()
  fetchCommentsPage(1, false)
}

watch(
  () => props.modelValue,
  (v) => {
    if (v) {
      nextTick(() => resetAndLoad())
    }
  }
)

watch(tab, (t) => {
  if (t === 'comments' && props.modelValue && !comments.value.length && !commentsLoading.value) {
    fetchCommentsPage(1, false)
  }
})
</script>

<style lang="scss" scoped>
.shop-panel-mask {
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
  left: 0;
  background: rgba(15, 20, 32, 0.42);
  z-index: 60;
  display: flex;
  align-items: flex-end;
}

.shop-panel {
  width: 100%;
  height: 68%;
  min-height: 0;
  background: #f7f9fc;
  border-radius: 18px 18px 0 0;
  display: flex;
  flex-direction: column;
}

.shop-panel__head {
  height: 54px;
  padding: 0 16px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  border-bottom: 1px solid #f1f2f4;
  flex-shrink: 0;
}

.shop-panel__title {
  font-size: 17px;
  font-weight: 600;
  color: #1f2329;
}

.shop-panel__close {
  font-size: 24px;
  line-height: 1;
  color: #8e96a3;
}

.shop-panel__tabs {
  display: flex;
  gap: 8px;
  padding: 10px 16px 10px;
  flex-shrink: 0;
}

.shop-tab {
  padding: 7px 12px;
  border-radius: 17px;
  background: #eef2f7;
  border: 1px solid #e6ebf2;
}

.shop-tab--active {
  background: #e9f2ff;
  border-color: rgba(47, 140, 255, 0.32);
}

.shop-tab__text {
  font-size: 13px;
  color: #5a6474;
  font-weight: 500;
}

.shop-tab--active .shop-tab__text {
  color: #2f8cff;
}

/* 关键：scroll-view 在 flex 下需要明确高度，否则部分端无法滚动 */
.shop-panel__body {
  flex: 1;
  min-height: 0;
  height: 0;
  padding: 0 16px 16px;
  box-sizing: border-box;
}

.shop-base,
.shop-comments {
  background: #ffffff;
  border: 1px solid #e9edf3;
  border-radius: 14px;
  padding: 10px 12px 12px;
  box-shadow: 0 3px 10px rgba(31, 35, 41, 0.05);
}

.shop-hero {
  padding: 2px 0 10px;
  border-bottom: 1px solid #f1f4f8;
  margin-bottom: 6px;
}

.shop-hero__name {
  display: block;
  font-size: 16px;
  font-weight: 700;
  color: #1f2329;
  line-height: 1.25;
}

.shop-hero__tags {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-top: 8px;
}

.shop-tag {
  font-size: 11px;
  color: #2f8cff;
  background: rgba(47, 140, 255, 0.12);
  border: 1px solid rgba(47, 140, 255, 0.18);
  padding: 2px 8px;
  border-radius: 999px;
}

.shop-tag--muted {
  color: #5a6474;
  background: #f3f6fb;
  border-color: #e5eaf1;
}

.shop-tag--price {
  color: #ff8a00;
  background: #fff7ea;
  border-color: #ffe4b8;
}

.shop-panel__hint {
  display: block;
  padding: 16px 0;
  font-size: 13px;
  color: #8e96a3;
}

.shop-panel__hint--center {
  text-align: center;
}

.shop-panel__error {
  display: block;
  padding: 12px 0;
  font-size: 13px;
  color: #d4380d;
  line-height: 1.5;
}

.shop-comments__header {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  margin-bottom: 10px;
}

.shop-comments__meta {
  display: block;
  font-size: 12px;
  color: #7e8797;
}

.shop-comments__meta--sub {
  font-size: 11px;
  color: #9aa2ae;
}

.shop-comments__more {
  margin: 8px 0 4px;
  padding: 10px;
  border-radius: 10px;
  background: #f3f6fb;
  border: 1px solid #e4e9f1;
  align-items: center;
  justify-content: center;
  display: flex;
}

.shop-comments__more--active {
  opacity: 0.75;
}

.shop-comments__more-text {
  font-size: 13px;
  color: #3d4b63;
  font-weight: 500;
}

.shop-row {
  padding: 11px 0;
  border-bottom: 1px solid #f1f4f8;
  display: flex;
  justify-content: space-between;
  gap: 10px;
}

.shop-row--last {
  border-bottom: none;
}

.shop-row__label {
  font-size: 13px;
  color: #7f8899;
}

.shop-row__value {
  flex: 1;
  text-align: right;
  font-size: 13px;
  color: #2b3340;
  font-weight: 500;
  word-break: break-all;
}

.comment-item {
  padding: 12px;
  border-radius: 12px;
  background: #f9fafc;
  border: 1px solid #eaedf2;
  margin-bottom: 10px;
}

.comment-item__head {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.comment-item__user {
  font-size: 13px;
  color: #2b3340;
  font-weight: 600;
}

.comment-item__score {
  display: flex;
  align-items: baseline;
  gap: 2px;
  color: #2f8cff;
  background: #eaf3ff;
  border: 1px solid #d7e8ff;
  border-radius: 999px;
  padding: 2px 8px;
}

.comment-item__score-num {
  font-size: 12px;
  font-weight: 700;
}

.comment-item__score-suffix {
  font-size: 10px;
  opacity: 0.9;
}

.comment-item__content {
  display: block;
  margin-top: 6px;
  padding-right: 6px;
  font-size: 13px;
  line-height: 1.6;
  color: #3c4556;
  white-space: pre-wrap;
  word-break: break-word;
}

.comment-item__time {
  display: block;
  margin-top: 4px;
  margin-bottom: 6px;
  padding-right: 6px;
  font-size: 11px;
  color: #9aa2ae;
  text-align: left;
}
</style>

