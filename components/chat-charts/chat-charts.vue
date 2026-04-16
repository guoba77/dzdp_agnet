<template>
  <view v-if="showBlock" class="chat-charts">
    <view v-if="dataNotice" class="chat-charts__notice">
      <text class="chat-charts__notice-text">{{ dataNotice }}</text>
    </view>

    <view
      v-for="(w, wi) in warningsDisplay"
      :key="'w-' + wi + (w.code || '')"
      class="chat-charts__warn"
      :class="{ 'chat-charts__warn--info': w.isRadarDowngrade }"
    >
      <text v-if="w.code" class="chat-charts__warn-code">{{ w.code }}</text>
      <text class="chat-charts__warn-text">{{ w.message }}</text>
      <text v-if="w.detailLine" class="chat-charts__warn-detail">{{ w.detailLine }}</text>
    </view>

    <view
      v-for="(line, li) in chartSummaryLines"
      :key="'s-' + li"
      class="chat-charts__summary"
    >
      <text class="chat-charts__summary-text">{{ line }}</text>
    </view>

    <view v-if="dimensionHint" class="chat-charts__dim">
      <text class="chat-charts__dim-text">{{ dimensionHint }}</text>
    </view>

    <view
      v-for="ch in chartsToDisplay"
      :key="ch.key"
      class="chat-charts__card"
    >
      <view class="chat-charts__card-head">
        <text class="chat-charts__card-title">{{ ch.title }}</text>
        <text class="chat-charts__card-type">{{ ch.typeLabel }}</text>
      </view>
      <view v-if="ch.insight" class="chat-charts__insight">
        <text class="chat-charts__insight-text">{{ ch.insight }}</text>
      </view>
      <view v-if="ch.metaLine" class="chat-charts__meta">
        <text class="chat-charts__meta-text">{{ ch.metaLine }}</text>
      </view>

      <ChatChartEchart
        :option="ch.echartsOption"
        :height-px="ch.chartHeight"
      />
    </view>
  </view>
</template>

<script setup>
import { computed } from 'vue'
import ChatChartEchart from '../chat-chart-echart/chat-chart-echart.vue'
import {
  CHART_THEME,
  chartAnimation,
  chartBaseTextStyle,
  chartTooltipAxis,
  chartTooltipItem,
  chartTooltipHeatmap,
  chartLegend,
  chartGridCartesian,
  chartGridHeatmap,
  chartXAxisCategory,
  chartYAxisValue,
  chartHeatmapAxes,
  chartVisualMapHeatmap,
  barGradient,
  lineAreaGradient,
  hexToRgba
} from '../../utils/chartTheme.js'

const props = defineProps({
  payload: {
    type: Object,
    default: null
  }
})

const typeLabel = (t) => {
  const m = {
    bar: '柱状图',
    line: '折线图',
    pie: '饼图',
    donut: '环形图',
    stacked_bar: '堆叠柱',
    heatmap: '热力图',
    radar: '雷达图'
  }
  return m[t] || t || '图表'
}

const dataNotice = computed(() => {
  const t = props.payload && props.payload.data_notice
  return t != null ? String(t).trim() : ''
})

const warnings = computed(() => {
  const w = props.payload && props.payload.warnings
  return Array.isArray(w) ? w : []
})

/** 雷达降级等 warning附带 detail 行展示 */
const warningsDisplay = computed(() =>
  warnings.value.map((w) => {
    const code = w && w.code != null ? String(w.code) : ''
    const message = (w && w.message != null ? String(w.message) : '') || code || '提示'
    const detail = w && w.detail && typeof w.detail === 'object' ? w.detail : {}
    let detailLine = ''
    if (code === 'CHART_RADAR_AXIS_INSUFFICIENT') {
      const bits = []
      if (detail.axis_count != null) bits.push(`当前维度：${detail.axis_count}`)
      if (detail.min_required != null) bits.push(`雷达图至少需 ${detail.min_required} 维`)
      if (detail.requested_type && detail.applied_type) {
        bits.push(`请求「${detail.requested_type}」→ 已用「${detail.applied_type}」展示`)
      }
      detailLine = bits.join(' · ')
    }
    return {
      code,
      message,
      detailLine,
      isRadarDowngrade: code === 'CHART_RADAR_AXIS_INSUFFICIENT'
    }
  })
)

const chartSummaryLines = computed(() => {
  const s = props.payload && props.payload.chart_summary
  if (!Array.isArray(s)) return []
  return s.map((x) => (x != null ? String(x) : '')).filter(Boolean)
})

const dimensionHint = computed(() => {
  const dc = props.payload && props.payload.dimension_context
  if (!dc || typeof dc !== 'object') return ''
  const resolved = Array.isArray(dc.resolved_dimensions)
    ? dc.resolved_dimensions.filter(Boolean).join('、')
    : ''
  const unresolved = Array.isArray(dc.unresolved_dimensions)
    ? dc.unresolved_dimensions.filter(Boolean).join('、')
    : ''
  const bits = []
  if (resolved) bits.push(`统计维度：${resolved}`)
  if (unresolved) bits.push(`未识别维度：${unresolved}`)
  return bits.join(' · ')
})

const maxCartesian = (categories, series, stacked) => {
  if (!Array.isArray(categories) || !Array.isArray(series)) return 1
  const n = categories.length
  if (stacked) {
    let mx = 0
    for (let ci = 0; ci < n; ci++) {
      let sum = 0
      for (const ser of series) {
        const arr = ser && Array.isArray(ser.values) ? ser.values : []
        sum += Number(arr[ci]) || 0
      }
      mx = Math.max(mx, sum)
    }
    return mx || 1
  }
  let mx = 0
  for (const ser of series) {
    const arr = ser && Array.isArray(ser.values) ? ser.values : []
    for (let i = 0; i < n; i++) mx = Math.max(mx, Number(arr[i]) || 0)
  }
  return mx || 1
}

const parseHeatmap = (data) => {
  if (!data || typeof data !== 'object') {
    return { rows: [], min: 0, max: 1, xLabels: null, yLabels: null }
  }
  const xLabels = Array.isArray(data.x_labels) ? data.x_labels.map(String) : null
  const yLabels = Array.isArray(data.y_labels) ? data.y_labels.map(String) : null
  if (Array.isArray(data.matrix)) {
    const rows = data.matrix.map((r) => (Array.isArray(r) ? r.map((c) => Number(c) || 0) : []))
    const flat = rows.flat()
    const min = flat.length ? Math.min(...flat) : 0
    const max = flat.length ? Math.max(...flat) : 1
    return { rows, min, max, xLabels, yLabels }
  }
  if (Array.isArray(data.rows) && data.rows.length) {
    const rows = data.rows.map((r) =>
      Array.isArray(r && r.values) ? r.values.map((c) => Number(c) || 0) : []
    )
    const flat = rows.flat()
    const min = flat.length ? Math.min(...flat) : 0
    const max = flat.length ? Math.max(...flat) : 1
    return { rows, min, max, xLabels, yLabels }
  }
  return { rows: [], min: 0, max: 1, xLabels, yLabels }
}

const formatNumber = (v) => {
  const n = Number(v)
  if (!Number.isFinite(n)) return '0'
  return Math.abs(n) >= 1000 ? n.toLocaleString('zh-CN') : String(Number(n.toFixed(2)))
}

const trimLabel = (name, max = 8) => {
  const s = String(name || '')
  return s.length > max ? `${s.slice(0, max)}…` : s
}

function buildCartesianEchartsOption(type, categories, series, isStacked) {
  const t = CHART_THEME
  const colors = t.series
  const barTops = [
    t.primaryLight,
    '#5BC0FF',
    '#5EE0D8',
    '#8EB0FF',
    '#B8A9FF',
    '#5ED9B5'
  ]
  const hasLegend = series.length > 1
  const nSer = series.length
  const enableZoom = categories.length > 10

  const seriesOpt = series.map((s, i) => {
    const base = colors[i % colors.length]
    const top = barTops[i % barTops.length]

    if (type === 'line') {
      return {
        name: s.name,
        type: 'line',
        smooth: 0.38,
        symbol: 'circle',
        symbolSize: 8,
        data: s.values,
        lineStyle: {
          width: 2.5,
          color: base,
          shadowBlur: 10,
          shadowColor: hexToRgba(base, 0.2)
        },
        itemStyle: {
          color: '#ffffff',
          borderColor: base,
          borderWidth: 2
        },
        areaStyle: { color: lineAreaGradient(base) }
      }
    }

    const isLastStack = isStacked && i === nSer - 1
    return {
      name: s.name,
      type: 'bar',
      stack: isStacked ? 'stack' : undefined,
      data: s.values,
      barMaxWidth: 30,
      barGap: isStacked ? '12%' : '28%',
      itemStyle: {
        color: isStacked ? base : barGradient(base, top),
        borderRadius: isStacked
          ? isLastStack
            ? [10, 10, 0, 0]
            : [0, 0, 0, 0]
          : [10, 10, 5, 5],
        shadowBlur: isStacked ? 0 : 8,
        shadowColor: hexToRgba(t.primary, 0.1),
        shadowOffsetY: 2
      },
      emphasis: {
        focus: 'series',
        itemStyle: {
          shadowBlur: 14,
          shadowColor: hexToRgba(base, 0.28)
        }
      }
    }
  })

  return {
    backgroundColor: 'transparent',
    ...chartAnimation(),
    ...chartBaseTextStyle(),
    color: colors,
    tooltip: {
      ...chartTooltipAxis(),
      formatter: (params) => {
        const arr = Array.isArray(params) ? params : [params]
        const first = arr[0] || {}
        const title = first.axisValueLabel || first.name || ''
        const rows = [...arr]
          .sort((a, b) => (Number(b.value) || 0) - (Number(a.value) || 0))
          .map((p) => {
            const marker = p.marker || ''
            return `${marker}${p.seriesName}：${formatNumber(p.value)}`
          })
        return `${title}<br/>${rows.join('<br/>')}`
      }
    },
    ...chartLegend(hasLegend),
    ...chartGridCartesian(hasLegend),
    xAxis: {
      ...chartXAxisCategory(categories),
      axisLabel: {
        ...chartXAxisCategory(categories).axisLabel,
        formatter: (v) => trimLabel(v, categories.length > 8 ? 6 : 10)
      }
    },
    yAxis: chartYAxisValue(),
    dataZoom: enableZoom
      ? [
          {
            type: 'inside',
            start: 0,
            end: 100
          },
          {
            type: 'slider',
            height: 12,
            bottom: 0,
            start: 0,
            end: Math.max(25, Math.round((10 / categories.length) * 100)),
            borderColor: 'transparent',
            backgroundColor: hexToRgba(t.primary, 0.08),
            fillerColor: hexToRgba(t.primary, 0.24),
            handleSize: 0
          }
        ]
      : undefined,
    series: seriesOpt
  }
}

function lightenSeriesColor(hex, mix) {
  const t = CHART_THEME
  try {
    const h = String(hex).replace('#', '')
    const r = parseInt(h.slice(0, 2), 16)
    const g = parseInt(h.slice(2, 4), 16)
    const b = parseInt(h.slice(4, 6), 16)
    const lr = Math.round(r + (255 - r) * mix)
    const lg = Math.round(g + (255 - g) * mix)
    const lb = Math.round(b + (255 - b) * mix)
    return `rgb(${lr},${lg},${lb})`
  } catch (e) {
    return t.primaryLight
  }
}

function buildPieEchartsOption(donut, items) {
  const t = CHART_THEME
  const colors = t.series
  const data = items.map((it, i) => ({
    name: it.name,
    value: Number(it.value) || 0,
    itemStyle: {
      color: {
        type: 'linear',
        x: 0,
        y: 0,
        x2: 1,
        y2: 1,
        colorStops: [
          { offset: 0, color: lightenSeriesColor(colors[i % colors.length], 0.25) },
          { offset: 1, color: colors[i % colors.length] }
        ]
      },
      borderRadius: 8,
      borderColor: '#ffffff',
      borderWidth: 2,
      shadowBlur: 12,
      shadowColor: hexToRgba(t.primary, 0.12)
    }
  }))

  return {
    backgroundColor: 'transparent',
    ...chartAnimation(),
    ...chartBaseTextStyle(),
    color: colors,
    tooltip: {
      ...chartTooltipItem(),
      formatter: `{b}<br/><span style="color:${t.primary};font-weight:600">{c}</span> · {d}%`
    },
    series: [
      {
        type: 'pie',
        radius: donut ? ['44%', '70%'] : '68%',
        center: ['50%', '50%'],
        padAngle: donut ? 1.2 : 0.8,
        roseType: false,
        avoidLabelOverlap: true,
        minShowLabelAngle: 4,
        label: {
          fontSize: 11,
          color: t.textBody,
          formatter: (p) => `${trimLabel(p.name, 6)}\n${p.percent}%`
        },
        labelLine: {
          length: 14,
          length2: 10,
          lineStyle: { color: t.line, width: 1 }
        },
        emphasis: {
          scale: true,
          scaleSize: 6,
          itemStyle: {
            shadowBlur: 22,
            shadowColor: hexToRgba(t.primary, 0.22)
          }
        },
        data
      }
    ]
  }
}

/** radar 与 bar/line 共用 categories + series */
function buildRadarEchartsOption(categories, series) {
  const t = CHART_THEME
  const colors = t.series
  let globalMax = 0
  for (const ser of series) {
    const arr = ser && Array.isArray(ser.values) ? ser.values : []
    for (const v of arr) {
      globalMax = Math.max(globalMax, Number(v) || 0)
    }
  }
  const radarMax = globalMax <= 0 ? 1 : Math.ceil(globalMax * 1.06)

  const radarData = series.map((s, i) => {
    const c = colors[i % colors.length]
    return {
      name: s.name,
      value: s.values,
      symbol: 'circle',
      symbolSize: 8,
      lineStyle: { width: 3, color: c },
      itemStyle: { color: c, borderColor: '#fff', borderWidth: 1 },
      areaStyle: { color: hexToRgba(c, 0.2) },
      label: {
        show: series.length === 1,
        formatter: ({ value }) => `${Math.round(Number(value) || 0)}`,
        color: t.textTitle,
        fontSize: 10,
        backgroundColor: 'rgba(255,255,255,0.9)',
        borderColor: hexToRgba(c, 0.3),
        borderWidth: 1,
        borderRadius: 8,
        padding: [2, 5]
      }
    }
  })

  const hasLegend = series.length > 1

  return {
    backgroundColor: 'transparent',
    ...chartAnimation(),
    ...chartBaseTextStyle(),
    color: colors,
    tooltip: {
      ...chartTooltipItem(),
      formatter: (p) => {
        const vals = (p && Array.isArray(p.value) ? p.value : [])
          .map((v, i) => ({
            name: categories[i] || `维度${i + 1}`,
            value: Number(v) || 0
          }))
          .sort((a, b) => b.value - a.value)
        const rows = vals.map((x) => `${x.name}：${formatNumber(x.value)}`)
        return `<strong>${p && p.seriesName ? p.seriesName : '统计项'}</strong><br/>${rows.join('<br/>')}`
      }
    },
    legend: {
      show: hasLegend,
      bottom: 2,
      left: 'center',
      icon: 'roundRect',
      itemWidth: 10,
      itemHeight: 6,
      itemGap: 14,
      textStyle: { fontSize: 11, color: t.textMuted },
      inactiveColor: t.lineSoft
    },
    radar: {
      indicator: categories.map((name) => ({
        name,
        min: 0,
        max: radarMax
      })),
      center: ['50%', hasLegend ? '47%' : '52%'],
      radius: hasLegend ? '56%' : '62%',
      shape: 'polygon',
      splitNumber: 5,
      axisName: {
        color: t.textBody,
        fontSize: 12,
        fontWeight: 500,
        margin: 8
      },
      axisNameGap: 10,
      splitLine: {
        lineStyle: {
          color: [hexToRgba(t.primary, 0.28), hexToRgba(t.primary, 0.2), hexToRgba(t.primary, 0.14)],
          width: 1,
          type: 'solid'
        }
      },
      splitArea: {
        show: true,
        areaStyle: {
          color: [hexToRgba(t.primary, 0.12), hexToRgba(t.primary, 0.04)]
        }
      },
      axisLine: { lineStyle: { color: hexToRgba(t.primary, 0.35), width: 1 } }
    },
    series: [
      {
        type: 'radar',
        data: radarData,
        emphasis: {
          areaStyle: { opacity: 0.5 },
          lineStyle: { width: 4 }
        }
      }
    ]
  }
}

function buildHeatmapEchartsOption(rows, heatMin, heatMax, xLabels, yLabels) {
  const t = CHART_THEME
  const rowN = rows.length
  const colN = rowN ? rows[0].length : 0
  const xCats =
    xLabels && xLabels.length === colN
      ? xLabels
      : Array.from({ length: colN }, (_, j) => String(j + 1))
  const yCats =
    yLabels && yLabels.length === rowN
      ? yLabels
      : Array.from({ length: rowN }, (_, i) => String(i + 1))
  const data = []
  rows.forEach((row, i) => row.forEach((v, j) => data.push([j, i, v])))
  const dense = rowN * colN > 60

  return {
    backgroundColor: 'transparent',
    ...chartAnimation(),
    ...chartBaseTextStyle(),
    tooltip: chartTooltipHeatmap(),
    ...chartGridHeatmap(),
    ...chartHeatmapAxes(xCats, yCats),
    visualMap: chartVisualMapHeatmap(heatMin, heatMax),
    series: [
      {
        type: 'heatmap',
        data,
        label: { show: !dense, fontSize: 9, color: t.textTitle },
        itemStyle: {
          borderColor: '#ffffff',
          borderWidth: 1,
          borderRadius: 3
        },
        emphasis: {
          itemStyle: {
            shadowBlur: 14,
            shadowColor: hexToRgba(t.primary, 0.32)
          }
        }
      }
    ]
  }
}

const normalizedCharts = computed(() => {
  const list = props.payload && Array.isArray(props.payload.charts) ? props.payload.charts : []
  return list.map((raw, idx) => {
    const ch = raw && typeof raw === 'object' ? raw : {}
    const id = ch.id != null ? String(ch.id) : 'chart-' + idx
    const title = ch.title != null ? String(ch.title) : '统计图'
    const type = String(ch.type || 'bar').toLowerCase()
    const insight = ch.insight != null ? String(ch.insight) : ''
    const data = ch.data && typeof ch.data === 'object' ? ch.data : {}
    const meta = ch.meta && typeof ch.meta === 'object' ? ch.meta : {}
    const metaParts = []
    if (meta.dimension) metaParts.push(`维度：${meta.dimension}`)
    if (meta.time_range) metaParts.push(`周期：${meta.time_range}`)
    if (meta.sample_size != null) metaParts.push(`样本：${meta.sample_size}`)
    if (meta.unit) metaParts.push(`单位：${meta.unit}`)
    const metaLine = metaParts.join(' · ')

    const base = {
      key: id,
      title,
      type,
      typeLabel: typeLabel(type),
      insight,
      metaLine,
      echartsOption: null,
      chartHeight: 268,
      fallbackText: ''
    }

    if (type === 'pie' || type === 'donut') {
      const items = Array.isArray(data.items) ? data.items : []
      if (!items.length) {
        return { ...base, fallbackText: '暂无图表数据' }
      }
      return {
        ...base,
        echartsOption: buildPieEchartsOption(type === 'donut', items),
        chartHeight: 280
      }
    }

    if (type === 'heatmap') {
      const { rows, min, max, xLabels, yLabels } = parseHeatmap(data)
      if (!rows.length) {
        return { ...base, fallbackText: '暂无法预览该热力图数据结构' }
      }
      const h = Math.min(400, 96 + rows.length * 28)
      return {
        ...base,
        echartsOption: buildHeatmapEchartsOption(rows, min, max, xLabels, yLabels),
        chartHeight: h
      }
    }

    const categories = Array.isArray(data.categories) ? data.categories.map(String) : []
    const series = Array.isArray(data.series)
      ? data.series.map((s, si) => ({
          name: s && s.name != null ? String(s.name) : '系列' + (si + 1),
          values: Array.isArray(s && s.values) ? s.values.map((v) => Number(v) || 0) : []
        }))
      : []

    if (!categories.length || !series.length) {
      return { ...base, fallbackText: '暂无图表数据' }
    }

    if (type === 'radar') {
      const h = series.length > 1 ? 348 : 308
      return {
        ...base,
        echartsOption: buildRadarEchartsOption(categories, series),
        chartHeight: h
      }
    }

    const isStacked = type === 'stacked_bar'
    maxCartesian(categories, series, isStacked)

    if (type !== 'bar' && type !== 'line' && type !== 'stacked_bar') {
      return { ...base, fallbackText: `暂不支持的图表类型：${type}` }
    }

    const h = type === 'line' ? 280 : Math.min(320, 220 + Math.max(0, categories.length - 6) * 8)

    return {
      ...base,
      echartsOption: buildCartesianEchartsOption(type, categories, series, isStacked),
      chartHeight: h
    }
  })
})

/** 至少有一张图能渲染时才展示整块图表区（无图不占位、不展示空卡片） */
const chartsToDisplay = computed(() =>
  normalizedCharts.value.filter((ch) => ch && ch.echartsOption)
)

const showBlock = computed(() => chartsToDisplay.value.length > 0)
</script>

<style scoped lang="scss">
.chat-charts {
  margin-top: 14px;
  padding-top: 12px;
  border-top: 1px solid rgba(22, 93, 255, 0.14);
}

.chat-charts__notice {
  padding: 10px 12px;
  margin-bottom: 10px;
  background: linear-gradient(135deg, rgba(22, 93, 255, 0.09) 0%, rgba(54, 207, 201, 0.06) 100%);
  border-radius: 10px;
  border: 1px solid rgba(22, 93, 255, 0.12);
}

.chat-charts__notice-text {
  font-size: 12px;
  color: #4a5568;
  line-height: 1.55;
}

.chat-charts__warn {
  padding: 8px 12px;
  margin-bottom: 8px;
  background: linear-gradient(135deg, rgba(255, 125, 0, 0.1) 0%, rgba(255, 77, 79, 0.06) 100%);
  border-radius: 10px;
  border: 1px solid rgba(255, 125, 0, 0.18);
}

.chat-charts__warn-text {
  font-size: 12px;
  color: #9a5b1a;
  line-height: 1.5;
}

.chat-charts__warn-code {
  display: block;
  font-size: 10px;
  color: #b45309;
  font-weight: 600;
  margin-bottom: 4px;
  letter-spacing: 0.02em;
}

.chat-charts__warn-detail {
  display: block;
  margin-top: 6px;
  font-size: 11px;
  color: #7a5c38;
  line-height: 1.45;
}

.chat-charts__warn--info {
  background: linear-gradient(
    135deg,
    rgba(22, 93, 255, 0.08) 0%,
    rgba(54, 207, 201, 0.06) 100%
  );
  border: 1px solid rgba(22, 93, 255, 0.18);
}

.chat-charts__warn--info .chat-charts__warn-code {
  color: #165dff;
}

.chat-charts__warn--info .chat-charts__warn-text {
  color: #3c4556;
}

.chat-charts__warn--info .chat-charts__warn-detail {
  color: #6b7280;
}

.chat-charts__summary {
  margin-bottom: 8px;
}

.chat-charts__summary-text {
  font-size: 12px;
  color: #3d4a5c;
  line-height: 1.5;
}

.chat-charts__dim {
  margin-bottom: 12px;
}

.chat-charts__dim-text {
  font-size: 11px;
  color: #7a8496;
  line-height: 1.45;
}

.chat-charts__card {
  margin-bottom: 16px;
  padding: 14px 14px 16px;
  background: linear-gradient(180deg, #ffffff 0%, #fafbfd 100%);
  border-radius: 14px;
  border: 1px solid rgba(22, 93, 255, 0.1);
  box-shadow: 0 8px 24px rgba(31, 42, 61, 0.06), 0 1px 0 rgba(255, 255, 255, 0.8) inset;
}

.chat-charts__card-head {
  flex-direction: row;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  margin-bottom: 8px;
}

.chat-charts__card-title {
  flex: 1;
  font-size: 15px;
  font-weight: 600;
  color: #1a2332;
  letter-spacing: 0.02em;
}

.chat-charts__card-type {
  font-size: 10px;
  color: #165dff;
  background: linear-gradient(135deg, rgba(22, 93, 255, 0.14) 0%, rgba(54, 207, 201, 0.12) 100%);
  padding: 4px 10px;
  border-radius: 999px;
  font-weight: 500;
}

.chat-charts__insight {
  margin-bottom: 10px;
}

.chat-charts__insight-text {
  font-size: 12px;
  color: #3c4556;
  line-height: 1.55;
}

.chat-charts__meta {
  margin-bottom: 10px;
}

.chat-charts__meta-text {
  font-size: 11px;
  color: #8b93a4;
  line-height: 1.45;
}

.chat-charts__fallback {
  padding: 20px 12px;
  align-items: center;
  justify-content: center;
}

.chat-charts__fallback-text {
  font-size: 12px;
  color: #8b93a4;
  line-height: 1.5;
  text-align: center;
}
</style>
