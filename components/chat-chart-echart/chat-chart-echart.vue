<template>
  <view class="chat-chart-echart" :style="{ height: heightPx + 'px' }">
    <LEchart
      ref="ecRef"
      :custom-style="'width:100%;height:' + heightPx + 'px'"
      @finished="onEchartFinished"
    />
  </view>
</template>

<script setup>
import { ref, watch, nextTick, onBeforeUnmount } from 'vue'
import * as echarts from 'echarts'
import LEchart from '../l-echart/l-echart.vue'

const props = defineProps({
  option: {
    type: Object,
    required: true
  },
  heightPx: {
    type: Number,
    default: 260
  }
})

const ecRef = ref(null)
let inited = false

const onEchartFinished = () => {
  nextTick(() => {
    const inst = ecRef.value
    if (!inst || !props.option || inited) return
    inst.init(echarts, null, {}, (chart) => {
      chart.setOption(props.option, true)
      inited = true
    })
  })
}

watch(
  () => props.option,
  () => {
    nextTick(() => {
      const inst = ecRef.value
      if (!inst || !props.option || !inited) return
      if (typeof inst.setOption === 'function') {
        inst.setOption(props.option, true)
      }
    })
  },
  { deep: true }
)

onBeforeUnmount(() => {
  inited = false
})
</script>

<style scoped lang="scss">
.chat-chart-echart {
  width: 100%;
  margin-top: 6px;
  border-radius: 12px;
  overflow: hidden;
  background: linear-gradient(
    165deg,
    #fafbfd 0%,
    #f0f4fc 45%,
    #e8f0ff 100%
  );
  border: 1px solid rgba(22, 93, 255, 0.08);
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.95),
    0 1px 12px rgba(22, 93, 255, 0.04);
}
</style>
