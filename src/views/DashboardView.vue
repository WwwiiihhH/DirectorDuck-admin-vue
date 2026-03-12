<script setup>
import { ref, computed, onMounted, onBeforeUnmount, watch, nextTick } from 'vue'
import { useTransition } from '@vueuse/core'
import request from '@/utils/request'
import { ElMessage } from 'element-plus'
import * as echarts from 'echarts'

const loading = ref(false)
const overview = ref(null)

const trendChartRef = ref(null)
const categoryChartRef = ref(null)
const statusChartRef = ref(null)
const avgGaugeRef = ref(null)
const todayGaugeRef = ref(null)

let trendChart = null
let categoryChart = null
let statusChart = null
let avgGauge = null
let todayGauge = null

const fetchOverview = async () => {
  loading.value = true
  try {
    const data = await request.get('/admin/dashboard/overview')
    overview.value = data
  } catch (e) {
    ElMessage.error('获取仪表盘数据失败')
  } finally {
    loading.value = false
  }
}

const username = computed(() => localStorage.getItem('admin-username') || '管理员')

const trend = computed(() => overview.value?.last7Days || [])
const maxTrend = computed(() => {
  const values = trend.value.map(t => t.count)
  return Math.max(10, ...values)
})

const avgScore = computed(() => overview.value?.avgScoreLast7Days ?? 0)
const todaySubmit = computed(() => overview.value?.todaySubmitCount ?? 0)

const userCountT = useTransition(computed(() => overview.value?.userCount ?? 0), { duration: 800 })
const sessionCountT = useTransition(computed(() => overview.value?.mockExamSessionCount ?? 0), { duration: 800 })
const resultCountT = useTransition(computed(() => overview.value?.mockExamResultCount ?? 0), { duration: 800 })
const questionCountT = useTransition(computed(() => overview.value?.questionTotalCount ?? 0), { duration: 800 })

const participantCountT = useTransition(computed(() => overview.value?.mockExamParticipantCount ?? 0), { duration: 800 })
const postCountT = useTransition(computed(() => overview.value?.postCount ?? 0), { duration: 800 })
const commentCountT = useTransition(computed(() => overview.value?.commentCount ?? 0), { duration: 800 })
const courseCountT = useTransition(computed(() => overview.value?.courseCount ?? 0), { duration: 800 })
const noticeCountT = useTransition(computed(() => overview.value?.noticeCount ?? 0), { duration: 800 })

const kpiCards = computed(() => [
  { label: '用户数', value: userCountT.value, sub: '注册用户总量', color: '#3b82f6', icon: 'User' },
  { label: '模考场次', value: sessionCountT.value, sub: '已创建场次', color: '#8b5cf6', icon: 'Calendar' },
  { label: '模考提交', value: resultCountT.value, sub: '累计提交次数', color: '#10b981', icon: 'Trophy' },
  { label: '题库题量', value: questionCountT.value, sub: '题库总题量', color: '#f97316', icon: 'Document' }
])

const opsCards = computed(() => [
  { label: '报名人数', value: participantCountT.value, icon: 'Tickets' },
  { label: '帖子数', value: postCountT.value, icon: 'ChatLineSquare' },
  { label: '评论数', value: commentCountT.value, icon: 'ChatSquare' },
  { label: '课程数', value: courseCountT.value, icon: 'VideoCamera' },
  { label: '公告数', value: noticeCountT.value, icon: 'Bell' }
])

const categoryRank = computed(() => {
  const list = overview.value?.questionCategory || []
  return [...list].sort((a, b) => (b.count || 0) - (a.count || 0))
})

const sessionStatus = computed(() => overview.value?.sessionStatus || [])

const recentList = computed(() =>
  (overview.value?.last7Days || []).map(d => ({
    date: d.date,
    count: d.count,
    avg: d.avgScore ?? 0
  }))
)

const formatNumber = (num) => Math.round(num ?? 0).toLocaleString()

const delayStyle = (i, base = 80) => ({ animationDelay: `${i * base}ms` })

const ensureCharts = () => {
  if (!trendChart && trendChartRef.value) trendChart = echarts.init(trendChartRef.value)
  if (!categoryChart && categoryChartRef.value) categoryChart = echarts.init(categoryChartRef.value)
  if (!statusChart && statusChartRef.value) statusChart = echarts.init(statusChartRef.value)
  if (!avgGauge && avgGaugeRef.value) avgGauge = echarts.init(avgGaugeRef.value)
  if (!todayGauge && todayGaugeRef.value) todayGauge = echarts.init(todayGaugeRef.value)
}

const renderCharts = () => {
  if (!overview.value) return
  ensureCharts()

  const days = trend.value.map(d => d.date)
  const counts = trend.value.map(d => d.count)
  const avgScores = trend.value.map(d => d.avgScore ?? 0)

  trendChart?.setOption({
    grid: { top: 60, left: 30, right: 40, bottom: 24 },
    tooltip: {
      trigger: 'axis',
      axisPointer: { type: 'cross', snap: true },
      backgroundColor: '#0f172a',
      borderWidth: 0,
      textStyle: { color: '#fff' }
    },
    legend: { data: ['提交', '均分'], top: 8, right: 10, textStyle: { color: '#64748b' } },
    xAxis: {
      type: 'category',
      data: days,
      axisLine: { lineStyle: { color: '#e2e8f0' } },
      axisLabel: { color: '#94a3b8' },
      axisPointer: { type: 'shadow' }
    },
    yAxis: [
      {
        type: 'value',
        name: '提交',
        axisLabel: { color: '#94a3b8' },
        splitLine: { lineStyle: { color: '#f1f5f9' } }
      },
      {
        type: 'value',
        name: '均分',
        min: 0,
        max: 100,
        axisLabel: { color: '#94a3b8' },
        splitLine: { show: false }
      }
    ],
    series: [
      {
        name: '提交',
        type: 'bar',
        data: counts,
        barWidth: '38%',
        itemStyle: {
          borderRadius: [8, 8, 0, 0],
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: '#60a5fa' },
            { offset: 1, color: '#2563eb' }
          ])
        }
      },
      {
        name: '均分',
        type: 'line',
        yAxisIndex: 1,
        data: avgScores,
        smooth: true,
        symbol: 'circle',
        symbolSize: 8,
        lineStyle: { width: 3, color: '#22c55e' },
        itemStyle: { color: '#22c55e' },
        areaStyle: {
          color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
            { offset: 0, color: 'rgba(34,197,94,0.35)' },
            { offset: 1, color: 'rgba(34,197,94,0.05)' }
          ])
        }
      }
    ]
  })

  const category = overview.value.questionCategory || []
  categoryChart?.setOption({
    tooltip: { trigger: 'item', backgroundColor: '#0f172a', textStyle: { color: '#fff' } },
    legend: { bottom: 0, textStyle: { color: '#64748b' } },
    series: [
      {
        type: 'pie',
        roseType: 'area',
        radius: ['20%', '80%'],
        center: ['50%', '45%'],
        label: { color: '#475569' },
        data: category.map((c, idx) => ({
          name: c.name,
          value: c.count,
          itemStyle: {
            color: ['#60a5fa', '#34d399', '#f59e0b', '#f97316', '#a78bfa', '#ef4444'][idx % 6]
          }
        }))
      }
    ]
  })

  statusChart?.setOption({
    tooltip: { trigger: 'item', backgroundColor: '#0f172a', textStyle: { color: '#fff' } },
    series: [
      {
        type: 'pie',
        radius: ['40%', '72%'],
        center: ['50%', '50%'],
        label: {
          formatter: '{b}\n{c}',
          color: '#475569',
          fontWeight: 600
        },
        data: sessionStatus.value.map((s, idx) => ({
          name: s.name,
          value: s.count,
          itemStyle: { color: ['#38bdf8', '#10b981', '#f97316'][idx % 3] }
        }))
      }
    ]
  })

  avgGauge?.setOption({
    series: [
      {
        type: 'gauge',
        startAngle: 210,
        endAngle: -30,
        min: 0,
        max: 100,
        progress: {
          show: true,
          width: 12,
          itemStyle: {
            color: new echarts.graphic.LinearGradient(1, 0, 0, 0, [
              { offset: 0, color: '#60a5fa' },
              { offset: 1, color: '#2563eb' }
            ])
          }
        },
        axisLine: { lineStyle: { width: 12, color: [[1, '#e5e7eb']] } },
        pointer: { width: 4, length: '60%' },
        axisTick: { show: false },
        splitLine: { length: 8, lineStyle: { color: '#e2e8f0' } },
        axisLabel: { color: '#94a3b8', distance: 6 },
        detail: {
          valueAnimation: true,
          fontSize: 22,
          color: '#0f172a',
          formatter: '{value}'
        },
        data: [{ value: avgScore.value, name: '7日均分' }],
        title: { offsetCenter: [0, '70%'], color: '#64748b', fontSize: 11 }
      }
    ]
  })

  const todayMax = Math.ceil(maxTrend.value * 1.2)
  todayGauge?.setOption({
    series: [
      {
        type: 'gauge',
        startAngle: 210,
        endAngle: -30,
        min: 0,
        max: todayMax,
        progress: {
          show: true,
          width: 12,
          itemStyle: {
            color: new echarts.graphic.LinearGradient(1, 0, 0, 0, [
              { offset: 0, color: '#34d399' },
              { offset: 1, color: '#10b981' }
            ])
          }
        },
        axisLine: { lineStyle: { width: 12, color: [[1, '#e5e7eb']] } },
        pointer: { width: 4, length: '60%' },
        axisTick: { show: false },
        splitLine: { length: 8, lineStyle: { color: '#e2e8f0' } },
        axisLabel: { color: '#94a3b8', distance: 6 },
        detail: {
          valueAnimation: true,
          fontSize: 22,
          color: '#0f172a',
          formatter: '{value}'
        },
        data: [{ value: todaySubmit.value, name: '今日提交' }],
        title: { offsetCenter: [0, '70%'], color: '#64748b', fontSize: 11 }
      }
    ]
  })
}

const handleResize = () => {
  trendChart?.resize()
  categoryChart?.resize()
  statusChart?.resize()
  avgGauge?.resize()
  todayGauge?.resize()
}

onMounted(async () => {
  await fetchOverview()
  await nextTick()
  renderCharts()
  window.addEventListener('resize', handleResize)
})

watch(
  () => overview.value,
  async () => {
    await nextTick()
    renderCharts()
  }
)

onBeforeUnmount(() => {
  window.removeEventListener('resize', handleResize)
  trendChart?.dispose()
  categoryChart?.dispose()
  statusChart?.dispose()
  avgGauge?.dispose()
  todayGauge?.dispose()
})
</script>

<template>
  <div class="dashboard">
    <div class="top-grid">
      <div class="profile-card fade-in" :style="delayStyle(0)">
        <div class="profile-header">
          <div class="avatar">{{ username.slice(0, 1) }}</div>
          <div>
            <div class="profile-name">{{ username }}</div>
            <div class="profile-role">系统管理员</div>
          </div>
        </div>
        <div class="profile-info">
          <div class="profile-item">
            <span>今日提交</span>
            <strong>{{ formatNumber(todaySubmit) }}</strong>
          </div>
          <div class="profile-item">
            <span>7日均分</span>
            <strong>{{ avgScore }}</strong>
          </div>
          <div class="profile-item">
            <span>总用户</span>
            <strong>{{ formatNumber(userCountT) }}</strong>
          </div>
        </div>
        <div class="profile-actions">
          <el-button type="primary" :loading="loading" @click="fetchOverview">刷新数据</el-button>
          <el-button type="info" plain>导出报表</el-button>
        </div>
      </div>

      <div class="gauge-grid">
        <div class="gauge-card fade-in" :style="delayStyle(1)">
          <div class="gauge-title">7日均分</div>
          <div ref="avgGaugeRef" class="gauge-body" />
        </div>
        <div class="gauge-card fade-in" :style="delayStyle(2)">
          <div class="gauge-title">今日提交</div>
          <div ref="todayGaugeRef" class="gauge-body" />
        </div>
      </div>
    </div>

    <div class="kpi-grid">
      <div v-for="(card, i) in kpiCards" :key="card.label" class="kpi-card fade-in" :style="delayStyle(i + 3)">
        <div class="kpi-icon" :style="{ background: card.color + '1a', color: card.color }">
          <el-icon><component :is="card.icon" /></el-icon>
        </div>
        <div class="kpi-content">
          <div class="kpi-label">{{ card.label }}</div>
          <div class="kpi-value">{{ formatNumber(card.value) }}</div>
          <div class="kpi-sub">{{ card.sub }}</div>
        </div>
      </div>
    </div>

    <div class="chart-grid">
      <div class="chart-card wide fade-in" :style="delayStyle(8)">
        <div class="chart-header">
          <div>
            <div class="chart-title">模考提交 & 均分趋势</div>
            <div class="chart-sub">近 7 天提交次数与平均得分</div>
          </div>
          <div class="chart-badge">总提交 {{ formatNumber(overview?.submitCountLast7Days) }}</div>
        </div>
        <div ref="trendChartRef" class="chart-body" />
      </div>

      <div class="chart-card fade-in" :style="delayStyle(9)">
        <div class="chart-header">
          <div>
            <div class="chart-title">题库分类 · 玫瑰图</div>
            <div class="chart-sub">Nightingale Rose 分布</div>
          </div>
        </div>
        <div ref="categoryChartRef" class="chart-body" />
      </div>

      <div class="chart-card fade-in" :style="delayStyle(10)">
        <div class="chart-header">
          <div>
            <div class="chart-title">模考场次状态</div>
            <div class="chart-sub">未开始 / 进行中 / 已结束</div>
          </div>
        </div>
        <div ref="statusChartRef" class="chart-body" />
      </div>
    </div>

    <div class="detail-grid">
      <div class="detail-card fade-in" :style="delayStyle(11)">
        <div class="detail-title">题库分类排行</div>
        <div class="detail-list">
          <div v-for="item in categoryRank" :key="item.name" class="detail-row">
            <span>{{ item.name }}</span>
            <strong>{{ formatNumber(item.count) }}</strong>
          </div>
        </div>
      </div>

      <div class="detail-card fade-in" :style="delayStyle(12)">
        <div class="detail-title">近 7 天提交明细</div>
        <div class="detail-list">
          <div v-for="item in recentList" :key="item.date" class="detail-row">
            <span>{{ item.date }}</span>
            <div class="detail-right">
              <span>{{ item.count }} 次</span>
              <span class="detail-muted">均分 {{ item.avg }}</span>
            </div>
          </div>
        </div>
      </div>
    </div>

    <div class="ops-grid">
      <div v-for="(item, i) in opsCards" :key="item.label" class="ops-card fade-in" :style="delayStyle(13 + i)">
        <div class="ops-icon">
          <el-icon><component :is="item.icon" /></el-icon>
        </div>
        <div>
          <div class="ops-label">{{ item.label }}</div>
          <div class="ops-value">{{ formatNumber(item.value) }}</div>
        </div>
      </div>
    </div>
  </div>
</template>

<style scoped>
.dashboard {
  display: flex;
  flex-direction: column;
  gap: 24px;
  padding: 12px;
  background: transparent; /* Use global background */
  min-height: 100%;
}

.fade-in {
  opacity: 0;
  transform: translateY(12px);
  animation: fadeIn 0.6s ease forwards;
}

@keyframes fadeIn {
  to {
    opacity: 1;
    transform: translateY(0);
  }
}

.top-grid {
  display: grid;
  grid-template-columns: 320px 1fr;
  gap: 18px;
}

.profile-card {
  background: var(--ios-glass-bg);
  backdrop-filter: var(--ios-glass-filter);
  -webkit-backdrop-filter: var(--ios-glass-filter);
  border-radius: var(--ios-radius-xl);
  padding: 24px;
  border: var(--ios-glass-border);
  box-shadow: var(--ios-shadow-md);
  display: flex;
  flex-direction: column;
  gap: 16px;
  transition: var(--ios-transition);
}
.profile-card:hover {
  transform: translateY(-4px);
  box-shadow: var(--ios-shadow-lg);
}
.profile-header {
  display: flex;
  gap: 12px;
  align-items: center;
}
.avatar {
  width: 52px;
  height: 52px;
  border-radius: 16px;
  background: linear-gradient(135deg, #60a5fa, #6366f1);
  color: #fff;
  font-size: 24px;
  font-weight: 700;
  display: flex;
  align-items: center;
  justify-content: center;
}
.profile-name {
  font-size: 18px;
  font-weight: 700;
  color: #0f172a;
}
.profile-role {
  margin-top: 4px;
  font-size: 12px;
  color: #94a3b8;
}
.profile-info {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}
.profile-item {
  background: rgba(255, 255, 255, 0.5);
  border: 1px solid rgba(255, 255, 255, 0.6);
  border-radius: var(--ios-radius-md);
  padding: 12px;
  display: flex;
  flex-direction: column;
  gap: 4px;
  font-size: 12px;
  color: #64748b;
}
.profile-item strong {
  font-size: 16px;
  color: #0f172a;
}
.profile-actions {
  display: flex;
  gap: 10px;
}

.gauge-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(240px, 1fr));
  gap: 16px;
}
.gauge-card {
  background: var(--ios-glass-bg);
  backdrop-filter: var(--ios-glass-filter);
  -webkit-backdrop-filter: var(--ios-glass-filter);
  border-radius: var(--ios-radius-xl);
  padding: 20px;
  border: var(--ios-glass-border);
  box-shadow: var(--ios-shadow-md);
  transition: var(--ios-transition);
}
.gauge-card:hover {
  transform: translateY(-4px);
  box-shadow: var(--ios-shadow-lg);
}
.gauge-title {
  font-weight: 600;
  color: #111827;
  margin-bottom: 8px;
}
.gauge-body {
  height: 220px;
  width: 100%;
}

.kpi-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
  gap: 16px;
}
.kpi-card {
  padding: 20px;
  display: flex;
  gap: 16px;
  background: var(--ios-glass-bg);
  backdrop-filter: var(--ios-glass-filter);
  -webkit-backdrop-filter: var(--ios-glass-filter);
  border: var(--ios-glass-border);
  border-radius: var(--ios-radius-xl);
  box-shadow: var(--ios-shadow-md);
  transition: var(--ios-transition);
}
.kpi-card:hover {
  transform: translateY(-4px) scale(1.02);
  box-shadow: var(--ios-shadow-lg);
}
.kpi-icon {
  width: 44px;
  height: 44px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 20px;
}
.kpi-content {
  display: flex;
  flex-direction: column;
}
.kpi-label {
  font-size: 13px;
  color: #6b7280;
}
.kpi-value {
  margin-top: 8px;
  font-size: 28px;
  font-weight: 700;
  color: #111827;
}
.kpi-sub {
  margin-top: 6px;
  font-size: 12px;
  color: #94a3b8;
}

.chart-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(320px, 1fr));
  gap: 16px;
}
.chart-card {
  background: var(--ios-glass-bg);
  backdrop-filter: var(--ios-glass-filter);
  -webkit-backdrop-filter: var(--ios-glass-filter);
  border-radius: var(--ios-radius-xl);
  padding: 20px;
  border: var(--ios-glass-border);
  box-shadow: var(--ios-shadow-md);
  display: flex;
  flex-direction: column;
  gap: 12px;
  transition: var(--ios-transition);
}
.chart-card:hover {
  box-shadow: var(--ios-shadow-lg);
}
.chart-card.wide {
  grid-column: span 2;
}
.chart-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
}
.chart-title {
  font-weight: 600;
  color: #111827;
}
.chart-sub {
  font-size: 12px;
  color: #94a3b8;
  margin-top: 4px;
}
.chart-badge {
  background: #eff6ff;
  color: #2563eb;
  padding: 6px 10px;
  border-radius: 10px;
  font-size: 12px;
}
.chart-body {
  width: 100%;
  height: 280px;
}

.detail-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(320px, 1fr));
  gap: 16px;
}
.detail-card {
  background: var(--ios-glass-bg);
  backdrop-filter: var(--ios-glass-filter);
  -webkit-backdrop-filter: var(--ios-glass-filter);
  border-radius: var(--ios-radius-xl);
  padding: 20px;
  border: var(--ios-glass-border);
  box-shadow: var(--ios-shadow-md);
  transition: var(--ios-transition);
}
.detail-card:hover {
  box-shadow: var(--ios-shadow-lg);
}
.detail-title {
  font-weight: 600;
  color: #111827;
  margin-bottom: 12px;
}
.detail-list {
  display: flex;
  flex-direction: column;
  gap: 10px;
}
.detail-row {
  display: flex;
  justify-content: space-between;
  padding: 12px 16px;
  background: rgba(255, 255, 255, 0.5);
  border: 1px solid rgba(255, 255, 255, 0.6);
  border-radius: var(--ios-radius-md);
  font-size: 14px;
  color: #475569;
  transition: var(--ios-transition);
}
.detail-row:hover {
  background: rgba(255, 255, 255, 0.8);
  transform: translateX(4px);
}
.detail-right {
  display: flex;
  gap: 12px;
  color: #0f172a;
  font-weight: 600;
}
.detail-muted {
  color: #94a3b8;
  font-weight: 500;
}

.ops-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(160px, 1fr));
  gap: 12px;
}
.ops-card {
  background: var(--ios-glass-bg);
  backdrop-filter: var(--ios-glass-filter);
  -webkit-backdrop-filter: var(--ios-glass-filter);
  border-radius: var(--ios-radius-md);
  padding: 16px;
  border: var(--ios-glass-border);
  display: flex;
  gap: 12px;
  align-items: center;
  box-shadow: var(--ios-shadow-sm);
  transition: var(--ios-transition);
}
.ops-card:hover {
  transform: translateY(-4px);
  box-shadow: var(--ios-shadow-md);
}
.ops-icon {
  width: 36px;
  height: 36px;
  border-radius: 10px;
  background: #f1f5f9;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #475569;
}
.ops-label {
  font-size: 12px;
  color: #64748b;
}
.ops-value {
  margin-top: 4px;
  font-size: 18px;
  font-weight: 600;
  color: #0f172a;
}

@media (max-width: 1100px) {
  .top-grid {
    grid-template-columns: 1fr;
  }
  .gauge-grid {
    grid-template-columns: 1fr;
  }
  .chart-grid {
    grid-template-columns: 1fr;
  }
  .chart-card.wide {
    grid-column: span 1;
  }
  .detail-grid {
    grid-template-columns: 1fr;
  }
}
</style>
