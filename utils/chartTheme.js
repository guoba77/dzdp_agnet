/**
 * 与聊天页、uView 主色一致的 ECharts 主题（蓝白极简 · 经营分析）
 * 对齐：导航/主色 #165DFF，用户气泡 #36a3ff→#2f8cff，助手区 #eceef2 / #fafbfd
 */

export const CHART_THEME = {
  primary: '#165DFF',
  primaryMid: '#3d7cff',
  primaryLight: '#5B8CFF',
  primaryWash: '#e8f0ff',
  accentTeal: '#36CFC9',
  accentSky: '#2F8CFF',
  accentSkyLight: '#36a3ff',

  textTitle: '#1a2332',
  textBody: '#3c4556',
  textMuted: '#8b93a4',

  line: '#c5d0e3',
  lineSoft: '#e2e8f2',
  gridSplit: '#eef1f7',

  cardSurface: '#fafbfd',
  tooltipBg: 'rgba(255, 255, 255, 0.98)',
  tooltipBorder: 'rgba(22, 93, 255, 0.2)',
  tooltipShadow: '0 8px 24px rgba(22, 93, 255, 0.08)',

  /** 多系列：主蓝系 + 青绿点缀，避免过于花哨 */
  series: [
    '#165DFF',
    '#2F8CFF',
    '#36CFC9',
    '#5B8CFF',
    '#7B66FF',
    '#3DCCA6'
  ],

  heatmap: ['#f4f8ff', '#c7ddff', '#6b9dff', '#165DFF', '#0e42c7']
}

export function hexToRgba(hex, alpha) {
  const h = String(hex || '').replace('#', '')
  if (h.length !== 6) return `rgba(22,93,255,${alpha})`
  const r = parseInt(h.slice(0, 2), 16)
  const g = parseInt(h.slice(2, 4), 16)
  const b = parseInt(h.slice(4, 6), 16)
  return `rgba(${r},${g},${b},${alpha})`
}

/** 柱条顶部略亮、底部主色 */
export function barGradient(bottomHex, topHex) {
  return {
    type: 'linear',
    x: 0,
    y: 0,
    x2: 0,
    y2: 1,
    colorStops: [
      { offset: 0, color: topHex },
      { offset: 1, color: bottomHex }
    ]
  }
}

export function lineAreaGradient(lineColor) {
  return {
    type: 'linear',
    x: 0,
    y: 0,
    x2: 0,
    y2: 1,
    colorStops: [
      { offset: 0, color: hexToRgba(lineColor, 0.22) },
      { offset: 0.55, color: hexToRgba(lineColor, 0.06) },
      { offset: 1, color: hexToRgba(lineColor, 0.02) }
    ]
  }
}

export function chartAnimation() {
  return {
    animation: true,
    animationDuration: 520,
    animationDurationUpdate: 320,
    animationEasing: 'cubicOut',
    animationEasingUpdate: 'cubicOut'
  }
}

export function chartBaseTextStyle() {
  const t = CHART_THEME
  return {
    textStyle: {
      fontFamily:
        'system-ui, -apple-system, "PingFang SC", "Helvetica Neue", sans-serif',
      color: t.textBody,
      fontSize: 11
    }
  }
}

export function chartTooltipAxis() {
  const t = CHART_THEME
  return {
    trigger: 'axis',
    confine: true,
    backgroundColor: t.tooltipBg,
    borderColor: t.tooltipBorder,
    borderWidth: 1,
    padding: [10, 14],
    extraCssText: `box-shadow:${t.tooltipShadow};border-radius:10px;`,
    axisPointer: {
      type: 'line',
      lineStyle: { color: t.primary, width: 1, type: 'dashed', opacity: 0.65 },
      crossStyle: { color: t.line }
    },
    textStyle: { color: t.textTitle, fontSize: 12 }
  }
}

export function chartTooltipItem() {
  const t = CHART_THEME
  return {
    trigger: 'item',
    confine: true,
    backgroundColor: t.tooltipBg,
    borderColor: t.tooltipBorder,
    borderWidth: 1,
    padding: [10, 14],
    extraCssText: `box-shadow:${t.tooltipShadow};border-radius:10px;`,
    textStyle: { color: t.textTitle, fontSize: 12 }
  }
}

export function chartTooltipHeatmap() {
  return {
    ...chartTooltipItem(),
    position: 'top'
  }
}

export function chartLegend(show, top = 4) {
  const t = CHART_THEME
  if (!show) return { legend: { show: false } }
  return {
    legend: {
      show: true,
      top,
      left: 'center',
      icon: 'roundRect',
      itemWidth: 10,
      itemHeight: 6,
      itemGap: 16,
      textStyle: { fontSize: 11, color: t.textMuted },
      inactiveColor: t.lineSoft
    }
  }
}

export function chartGridCartesian(hasLegend) {
  return {
    grid: {
      left: 6,
      right: 10,
      top: hasLegend ? 40 : 22,
      bottom: 6,
      containLabel: true
    }
  }
}

export function chartGridHeatmap() {
  return {
    grid: { left: 10, right: 62, top: 10, bottom: 10, containLabel: true }
  }
}

export function chartXAxisCategory(categories) {
  const t = CHART_THEME
  const rotate = categories.length > 8 ? 32 : 0
  return {
    type: 'category',
    data: categories,
    axisLine: {
      show: true,
      lineStyle: { color: t.line, width: 1 }
    },
    axisTick: { show: false },
    axisLabel: {
      color: t.textMuted,
      fontSize: 10,
      rotate,
      interval: 0,
      margin: 10
    }
  }
}

export function chartYAxisValue() {
  const t = CHART_THEME
  return {
    type: 'value',
    axisLine: { show: false },
    axisTick: { show: false },
    axisLabel: { color: t.textMuted, fontSize: 10 },
    splitLine: {
      lineStyle: { type: 'dashed', color: t.gridSplit, width: 1 }
    }
  }
}

export function chartHeatmapAxes(xCats, yCats) {
  const t = CHART_THEME
  const areaStyle = {
    color: [hexToRgba(t.primary, 0.07), hexToRgba(t.primaryWash, 0.5)]
  }
  return {
    xAxis: {
      type: 'category',
      data: xCats,
      splitArea: { show: true, areaStyle },
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: { fontSize: 10, color: t.textMuted }
    },
    yAxis: {
      type: 'category',
      data: yCats,
      splitArea: { show: true, areaStyle },
      axisLine: { show: false },
      axisTick: { show: false },
      axisLabel: { fontSize: 10, color: t.textMuted }
    }
  }
}

export function chartVisualMapHeatmap(min, max) {
  const t = CHART_THEME
  return {
    min,
    max,
    calculable: true,
    orient: 'vertical',
    right: 6,
    top: 'middle',
    itemWidth: 12,
    itemHeight: 112,
    textStyle: { fontSize: 10, color: t.textMuted },
    borderColor: t.lineSoft,
    backgroundColor: hexToRgba(t.primaryWash, 0.35),
    padding: [6, 8],
    inRange: { color: [...t.heatmap] }
  }
}
