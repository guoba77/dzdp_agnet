<template>
  <view v-if="modelValue" class="as-mask" @tap="emitClose">
    <view class="as-sheet" @tap.stop>
      <view class="as-panel">
        <view v-if="title" class="as-title">
          <text class="as-title__text">{{ title }}</text>
        </view>

        <view v-for="(group, gi) in groups" :key="gi" class="as-group">
          <view
            v-for="(item, ii) in group"
            :key="ii"
            class="as-item"
            :class="{ 'as-item--danger': item.danger }"
            hover-class="as-item--active"
            :hover-stay-time="80"
            @tap="onPick(item)"
          >
            <text class="as-item__text" :class="{ 'as-item__text--danger': item.danger }">
              {{ item.label }}
            </text>
          </view>
        </view>

        <view class="as-group">
          <view class="as-item" hover-class="as-item--active" :hover-stay-time="80" @tap="emitClose">
            <text class="as-item__text">{{ cancelText }}</text>
          </view>
        </view>
      </view>
    </view>
  </view>
</template>

<script setup>
const props = defineProps({
  modelValue: { type: Boolean, default: false },
  title: { type: String, default: '' },
  // groups: Array<Array<{ key: string, label: string, danger?: boolean }>>
  groups: { type: Array, default: () => [] },
  cancelText: { type: String, default: '取消' }
})

const emit = defineEmits(['update:modelValue', 'select', 'close'])

const emitClose = () => {
  emit('update:modelValue', false)
  emit('close')
}

const onPick = (item) => {
  emit('select', item)
  emitClose()
}
</script>

<style scoped>
.as-mask {
  position: absolute;
  left: 0;
  right: 0;
  top: 0;
  bottom: 0;
  background: rgba(15, 20, 32, 0.42);
  z-index: 50;
  display: flex;
  justify-content: center;
  align-items: flex-end;
  animation: as-mask-fade-in 0.2s ease-out;
}

.as-sheet {
  width: 100%;
  padding: 0 12px calc(10px + env(safe-area-inset-bottom));
  box-sizing: border-box;
  animation: as-sheet-slide-up 0.24s cubic-bezier(0.22, 0.8, 0.24, 1);
}

.as-panel {
  width: 100%;
  border-radius: 16px;
  background: rgba(255, 255, 255, 0.98);
  box-shadow: 0 18px 40px rgba(18, 33, 61, 0.18);
  overflow: hidden;
  padding: 6px 0;
  box-sizing: border-box;
}

.as-title {
  padding: 10px 12px 6px;
}

.as-title__text {
  font-size: 13px;
  color: #8e96a3;
}

.as-group {
  margin: 0 0 8px 0;
  padding: 0 10px;
  box-sizing: border-box;
}

.as-group:last-of-type {
  margin-bottom: 0;
}

.as-item {
  height: 46px;
  border-radius: 12px;
  background: #ffffff;
  display: flex;
  align-items: center;
  justify-content: center;
}

.as-item + .as-item {
  margin-top: 1px;
}

.as-item--active {
  background: #f6f8fb;
}

@keyframes as-mask-fade-in {
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
}

@keyframes as-sheet-slide-up {
  from {
    transform: translateY(100%);
    opacity: 0.92;
  }
  to {
    transform: translateY(0);
    opacity: 1;
  }
}

.as-item__text {
  font-size: 16px;
  color: #1f2329;
  font-weight: 500;
}

.as-item__text--danger {
  color: #ff4d4f;
}

</style>
