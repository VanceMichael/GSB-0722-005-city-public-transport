<template>
  <div class="dashboard-page">
    <div class="dashboard-header">
      <div class="header-title">
        <el-icon :size="40" color="#00d4ff"><DataAnalysis /></el-icon>
        <h1>城市公共交通运营数据可视化大屏</h1>
      </div>
      <div class="header-info">
        <div class="time-display">{{ currentTime }}</div>
        <el-button type="primary" plain @click="goBack">
          <el-icon><Back /></el-icon>
          返回首页
        </el-button>
      </div>
    </div>

    <div class="dashboard-content">
      <div class="dashboard-left">
        <el-card class="stat-card">
          <template #header>
            <span class="card-title">运营概览</span>
          </template>
          <div class="stat-grid">
            <div class="stat-item">
              <div class="stat-icon primary">
                <el-icon :size="32"><Bus /></el-icon>
              </div>
              <div class="stat-info">
                <div class="stat-value">{{ stats.totalLines }}</div>
                <div class="stat-label">运营线路</div>
              </div>
            </div>
            <div class="stat-item">
              <div class="stat-icon success">
                <el-icon :size="32"><Location /></el-icon>
              </div>
              <div class="stat-info">
                <div class="stat-value">{{ stats.totalStations }}</div>
                <div class="stat-label">运营站点</div>
              </div>
            </div>
            <div class="stat-item">
              <div class="stat-icon warning">
                <el-icon :size="32"><Van /></el-icon>
              </div>
              <div class="stat-info">
                <div class="stat-value">{{ stats.totalBuses }}</div>
                <div class="stat-label">运营车辆</div>
              </div>
            </div>
            <div class="stat-item">
              <div class="stat-icon danger">
                <el-icon :size="32"><User /></el-icon>
              </div>
              <div class="stat-info">
                <div class="stat-value">{{ stats.totalPassengers }}</div>
                <div class="stat-label">今日客流</div>
              </div>
            </div>
          </div>
        </el-card>

        <el-card class="chart-card">
          <template #header>
            <span class="card-title">线路客流量排名</span>
          </template>
          <div ref="lineChartRef" class="chart-container"></div>
        </el-card>

        <el-card class="chart-card">
          <template #header>
            <span class="card-title">站点客流量分布</span>
          </template>
          <div ref="stationChartRef" class="chart-container"></div>
        </el-card>
      </div>

      <div class="dashboard-center">
        <el-card class="map-card">
          <template #header>
            <div class="header-row">
              <span class="card-title">实时公交运行地图</span>
              <el-tag type="success" effect="dark">实时更新中</el-tag>
            </div>
          </template>
          <div ref="mapChartRef" class="map-chart-container"></div>
        </el-card>

        <el-card class="status-card">
          <template #header>
            <span class="card-title">实时运行状态</span>
          </template>
          <div class="status-grid">
            <div class="status-item">
              <div class="status-value on-time">{{ stats.onTimeRate }}%</div>
              <div class="status-label">准点率</div>
              <el-progress :percentage="stats.onTimeRate" :color="getProgressColor(stats.onTimeRate)" :stroke-width="8" />
            </div>
            <div class="status-item">
              <div class="status-value warning">{{ stats.avgLoadFactor }}%</div>
              <div class="status-label">平均满载率</div>
              <el-progress :percentage="stats.avgLoadFactor" :color="getProgressColor(stats.avgLoadFactor)" :stroke-width="8" />
            </div>
            <div class="status-item">
              <div class="status-value success">{{ stats.avgSpeed }} km/h</div>
              <div class="status-label">平均运行速度</div>
              <el-progress :percentage="Math.min(stats.avgSpeed, 100)" color="#67c23a" :stroke-width="8" />
            </div>
          </div>
        </el-card>
      </div>

      <div class="dashboard-right">
        <el-card class="chart-card">
          <template #header>
            <span class="card-title">24小时客流变化趋势</span>
          </template>
          <div ref="trendChartRef" class="chart-container"></div>
        </el-card>

        <el-card class="chart-card">
          <template #header>
            <span class="card-title">线路类型分布</span>
          </template>
          <div ref="typeChartRef" class="chart-container"></div>
        </el-card>

        <el-card class="alarm-card">
          <template #header>
            <div class="header-row">
              <span class="card-title">实时告警信息</span>
              <el-badge :value="alarms.length" class="alarm-badge">
                <el-icon :size="18" color="#f56c6c"><Bell /></el-icon>
              </el-badge>
            </div>
          </template>
          <div class="alarm-list">
            <el-empty v-if="alarms.length === 0" description="暂无告警信息" :image-size="40" />
            <div v-else v-for="(alarm, index) in alarms" :key="index" class="alarm-item" :class="alarm.level">
              <div class="alarm-icon">
                <el-icon v-if="alarm.level === 'danger'" color="#f56c6c"><Warning /></el-icon>
                <el-icon v-else-if="alarm.level === 'warning'" color="#e6a23c"><WarningFilled /></el-icon>
                <el-icon v-else color="#67c23a"><InfoFilled /></el-icon>
              </div>
              <div class="alarm-content">
                <div class="alarm-title">{{ alarm.title }}</div>
                <div class="alarm-time">{{ alarm.time }}</div>
              </div>
            </div>
          </div>
        </el-card>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, nextTick } from 'vue'
import { useRouter } from 'vue-router'
import * as echarts from 'echarts'
import { busLines, stations, generateBusPositions } from '@/mock/data'

const router = useRouter()

let lineChart = null
let stationChart = null
let mapChart = null
let trendChart = null
let typeChart = null
let updateTimer = null

const lineChartRef = ref(null)
const stationChartRef = ref(null)
const mapChartRef = ref(null)
const trendChartRef = ref(null)
const typeChartRef = ref(null)

const currentTime = ref('')
const busPositions = ref([])

const stats = computed(() => ({
  totalLines: busLines.length,
  totalStations: stations.length,
  totalBuses: Math.floor(Math.random() * 10) + 20,
  totalPassengers: Math.floor(Math.random() * 10000) + 50000,
  onTimeRate: Math.floor(Math.random() * 10) + 90,
  avgLoadFactor: Math.floor(Math.random() * 20) + 60,
  avgSpeed: Math.floor(Math.random() * 10) + 35
}))

const alarms = computed(() => {
  const alarmList = [
    {
      level: 'warning',
      title: '1路公交车预计晚点2分钟',
      time: new Date().toLocaleTimeString()
    }
  ]
  
  if (Math.random() > 0.7) {
    alarmList.push({
      level: 'info',
      title: '3路快速公交已到达终点站',
      time: new Date().toLocaleTimeString()
    })
  }
  
  return alarmList
})

const updateTime = () => {
  currentTime.value = new Date().toLocaleString('zh-CN', {
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  })
}

const getProgressColor = (value) => {
  if (value >= 90) return '#67c23a'
  if (value >= 70) return '#e6a23c'
  return '#f56c6c'
}

const initCharts = () => {
  if (lineChartRef.value) {
    lineChart = echarts.init(lineChartRef.value)
    const lineData = busLines.map(line => ({
      name: line.name + '路',
      value: Math.floor(Math.random() * 5000) + 2000
    })).sort((a, b) => b.value - a.value)
    
    lineChart.setOption({
      tooltip: {
        trigger: 'axis',
        axisPointer: {
          type: 'shadow'
        }
      },
      grid: {
        left: '3%',
        right: '4%',
        bottom: '3%',
        containLabel: true
      },
      xAxis: {
        type: 'value',
        axisLabel: {
          color: '#909399'
        },
        axisLine: {
          lineStyle: {
            color: '#444'
          }
        }
      },
      yAxis: {
        type: 'category',
        data: lineData.map(d => d.name),
        axisLabel: {
          color: '#909399'
        },
        axisLine: {
          lineStyle: {
            color: '#444'
          }
        }
      },
      series: [
        {
          name: '客流量',
          type: 'bar',
          data: lineData.map((d, index) => ({
            value: d.value,
            itemStyle: {
              color: new echarts.graphic.LinearGradient(0, 0, 1, 0, [
                { offset: 0, color: ['#409eff', '#67c23a', '#e6a23c', '#f56c6c'][index % 4] },
                { offset: 1, color: ['#66b1ff', '#85ce61', '#ebb563', '#f78989'][index % 4] }
              ])
            }
          })),
          barWidth: '60%'
        }
      ]
    })
  }

  if (stationChartRef.value) {
    stationChart = echarts.init(stationChartRef.value)
    const stationData = stations.slice(0, 8).map(s => ({
      name: s.name,
      value: Math.floor(Math.random() * 3000) + 1000
    }))
    
    stationChart.setOption({
      tooltip: {
        trigger: 'item',
        formatter: '{b}: {c} ({d}%)'
      },
      legend: {
        orient: 'vertical',
        left: 'left',
        textStyle: {
          color: '#909399'
        }
      },
      series: [
        {
          name: '站点客流',
          type: 'pie',
          radius: ['40%', '70%'],
          avoidLabelOverlap: false,
          itemStyle: {
            borderRadius: 10,
            borderColor: '#1e1e2e',
            borderWidth: 2
          },
          label: {
            show: true,
            color: '#909399'
          },
          emphasis: {
            label: {
              show: true,
              fontSize: 14,
              fontWeight: 'bold'
            }
          },
          data: stationData
        }
      ]
    })
  }

  if (mapChartRef.value) {
    mapChart = echarts.init(mapChartRef.value)
    updateMapChart()
  }

  if (trendChartRef.value) {
    trendChart = echarts.init(trendChartRef.value)
    const hours = Array.from({ length: 24 }, (_, i) => `${i}:00`)
    const data = hours.map(() => Math.floor(Math.random() * 3000) + 500)
    
    trendChart.setOption({
      tooltip: {
        trigger: 'axis'
      },
      grid: {
        left: '3%',
        right: '4%',
        bottom: '3%',
        containLabel: true
      },
      xAxis: {
        type: 'category',
        boundaryGap: false,
        data: hours,
        axisLabel: {
          color: '#909399',
          interval: 3
        },
        axisLine: {
          lineStyle: {
            color: '#444'
          }
        }
      },
      yAxis: {
        type: 'value',
        axisLabel: {
          color: '#909399'
        },
        axisLine: {
          lineStyle: {
            color: '#444'
          }
        },
        splitLine: {
          lineStyle: {
            color: '#333'
          }
        }
      },
      series: [
        {
          name: '客流量',
          type: 'line',
          smooth: true,
          symbol: 'circle',
          symbolSize: 8,
          sampling: 'lttb',
          itemStyle: {
            color: '#409eff'
          },
          areaStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: 'rgba(64, 158, 255, 0.5)' },
              { offset: 1, color: 'rgba(64, 158, 255, 0.05)' }
            ])
          },
          data: data
        }
      ]
    })
  }

  if (typeChartRef.value) {
    typeChart = echarts.init(typeChartRef.value)
    const typeData = [
      { name: '常规公交', value: 3 },
      { name: '快速公交', value: 1 },
      { name: '夜班车', value: 1 }
    ]
    
    typeChart.setOption({
      tooltip: {
        trigger: 'item',
        formatter: '{b}: {c}条 ({d}%)'
      },
      series: [
        {
          name: '线路类型',
          type: 'pie',
          radius: '65%',
          center: ['50%', '50%'],
          data: typeData,
          emphasis: {
            itemStyle: {
              shadowBlur: 10,
              shadowOffsetX: 0,
              shadowColor: 'rgba(0, 0, 0, 0.5)'
            }
          },
          label: {
            color: '#909399'
          },
          itemStyle: {
            borderColor: '#1e1e2e',
            borderWidth: 2
          }
        }
      ]
    })
  }
}

const updateMapChart = () => {
  if (!mapChart) return
  
  const allStations = []
  const allConnections = []
  const busMarkers = []
  
  busLines.forEach(line => {
    line.stations.forEach((station, index) => {
      if (!allStations.find(s => s.name === station.name)) {
        allStations.push({
          name: station.name,
          value: [station.lng, station.lat],
          lineNames: [line.name]
        })
      } else {
        const existing = allStations.find(s => s.name === station.name)
        if (!existing.lineNames.includes(line.name)) {
          existing.lineNames.push(line.name)
        }
      }
      
      if (index < line.stations.length - 1) {
        const nextStation = line.stations[index + 1]
        allConnections.push({
          coords: [
            [station.lng, station.lat],
            [nextStation.lng, nextStation.lat]
          ],
          lineName: line.name
        })
      }
    })
  })
  
  busPositions.value = generateBusPositions()
  
  const colors = ['#409eff', '#67c23a', '#e6a23c', '#f56c6c', '#909399']
  
  busPositions.value.forEach((bus, index) => {
    busMarkers.push({
      name: bus.busNumber,
      value: [bus.lng, bus.lat, bus.lineName, bus.currentStation, bus.speed],
      symbolSize: 18,
      itemStyle: {
        color: colors[index % colors.length]
      }
    })
  })
  
  const option = {
    backgroundColor: 'transparent',
    tooltip: {
      trigger: 'item',
      formatter: (params) => {
        if (params.seriesType === 'effectScatter') {
          return `
            <div style="font-weight: bold; margin-bottom: 8px">${params.data.name}</div>
            <div>线路: ${params.data.value[2]}路</div>
            <div>当前站: ${params.data.value[3]}</div>
            <div>速度: ${params.data.value[4]} km/h</div>
          `
        }
        if (params.seriesType === 'scatter') {
          return `
            <div style="font-weight: bold; margin-bottom: 8px">${params.data.name}</div>
            <div>经过线路: ${params.data.lineNames?.join(', ') || ''}路</div>
          `
        }
        return params.name
      }
    },
    grid: {
      left: '1%',
      right: '1%',
      bottom: '1%',
      top: '1%',
      containLabel: true
    },
    xAxis: {
      type: 'value',
      show: false,
      min: 116.38,
      max: 116.50
    },
    yAxis: {
      type: 'value',
      show: false,
      min: 39.89,
      max: 40.00
    },
    series: [
      {
        type: 'lines',
        coordinateSystem: 'cartesian2d',
        polyline: true,
        data: allConnections.map((conn, index) => ({
          coords: conn.coords,
          lineStyle: {
            color: colors[index % colors.length],
            width: 2,
            opacity: 0.6
          }
        })),
        silent: true
      },
      {
        type: 'scatter',
        coordinateSystem: 'cartesian2d',
        data: allStations.map(station => ({
          name: station.name,
          value: station.value,
          lineNames: station.lineNames,
          symbolSize: 12,
          itemStyle: {
            color: '#67c23a'
          }
        }))
      },
      {
        type: 'effectScatter',
        coordinateSystem: 'cartesian2d',
        data: busMarkers,
        rippleEffect: {
          brushType: 'stroke',
          scale: 2.5
        },
        label: {
          show: true,
          formatter: (params) => params.data.name.replace(/^.*-/, ''),
          position: 'top',
          fontSize: 10,
          color: '#fff'
        }
      }
    ]
  }
  
  mapChart.setOption(option)
}

const goBack = () => {
  router.push('/home')
}

onMounted(() => {
  updateTime()
  setInterval(updateTime, 1000)
  
  nextTick(() => {
    initCharts()
  })
  
  updateTimer = setInterval(() => {
    updateMapChart()
  }, 5000)
})

onUnmounted(() => {
  if (updateTimer) {
    clearInterval(updateTimer)
  }
  lineChart && lineChart.dispose()
  stationChart && stationChart.dispose()
  mapChart && mapChart.dispose()
  trendChart && trendChart.dispose()
  typeChart && typeChart.dispose()
})
</script>

<style scoped>
.dashboard-page {
  width: 100vw;
  height: 100vh;
  background: linear-gradient(135deg, #0c1929 0%, #1a2a3a 50%, #0c1929 100%);
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.dashboard-header {
  height: 70px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0 30px;
  background: linear-gradient(90deg, rgba(0, 212, 255, 0.1) 0%, rgba(64, 158, 255, 0.1) 50%, rgba(0, 212, 255, 0.1) 100%);
  border-bottom: 1px solid rgba(0, 212, 255, 0.3);
}

.header-title {
  display: flex;
  align-items: center;
  gap: 15px;
}

.header-title h1 {
  margin: 0;
  font-size: 28px;
  font-weight: bold;
  color: #00d4ff;
  text-shadow: 0 0 10px rgba(0, 212, 255, 0.5);
  letter-spacing: 4px;
}

.header-info {
  display: flex;
  align-items: center;
  gap: 20px;
}

.time-display {
  font-size: 18px;
  color: #00d4ff;
  font-weight: bold;
  text-shadow: 0 0 10px rgba(0, 212, 255, 0.3);
}

.dashboard-content {
  flex: 1;
  display: flex;
  padding: 15px;
  gap: 15px;
  overflow: hidden;
}

.dashboard-left,
.dashboard-center,
.dashboard-right {
  display: flex;
  flex-direction: column;
  gap: 15px;
}

.dashboard-left {
  width: 28%;
}

.dashboard-center {
  flex: 1;
}

.dashboard-right {
  width: 25%;
}

.card-title {
  color: #00d4ff;
  font-weight: bold;
  font-size: 14px;
}

.header-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.stat-card,
.chart-card,
.map-card,
.status-card,
.alarm-card {
  background: rgba(10, 20, 35, 0.8);
  border: 1px solid rgba(0, 212, 255, 0.3);
  border-radius: 8px;
  backdrop-filter: blur(10px);
}

.stat-card {
  flex-shrink: 0;
}

.chart-card {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
}

.chart-container {
  flex: 1;
  width: 100%;
  min-height: 200px;
}

.map-card {
  flex: 2;
  display: flex;
  flex-direction: column;
  min-height: 0;
}

.map-chart-container {
  flex: 1;
  width: 100%;
  min-height: 300px;
}

.status-card {
  flex-shrink: 0;
}

.alarm-card {
  flex-shrink: 0;
  max-height: 200px;
}

.stat-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 15px;
}

.stat-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px;
  background: rgba(0, 212, 255, 0.05);
  border-radius: 8px;
  border: 1px solid rgba(0, 212, 255, 0.1);
}

.stat-icon {
  width: 60px;
  height: 60px;
  border-radius: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.stat-icon.primary {
  background: linear-gradient(135deg, rgba(64, 158, 255, 0.3) 0%, rgba(64, 158, 255, 0.1) 100%);
  color: #409eff;
}

.stat-icon.success {
  background: linear-gradient(135deg, rgba(103, 194, 58, 0.3) 0%, rgba(103, 194, 58, 0.1) 100%);
  color: #67c23a;
}

.stat-icon.warning {
  background: linear-gradient(135deg, rgba(230, 162, 60, 0.3) 0%, rgba(230, 162, 60, 0.1) 100%);
  color: #e6a23c;
}

.stat-icon.danger {
  background: linear-gradient(135deg, rgba(245, 108, 108, 0.3) 0%, rgba(245, 108, 108, 0.1) 100%);
  color: #f56c6c;
}

.stat-info {
  display: flex;
  flex-direction: column;
}

.stat-value {
  font-size: 24px;
  font-weight: bold;
  color: #fff;
}

.stat-label {
  font-size: 12px;
  color: #909399;
  margin-top: 4px;
}

.status-grid {
  display: flex;
  justify-content: space-between;
  gap: 20px;
}

.status-item {
  flex: 1;
  text-align: center;
}

.status-value {
  font-size: 28px;
  font-weight: bold;
  margin-bottom: 8px;
}

.status-value.on-time {
  color: #67c23a;
}

.status-value.warning {
  color: #e6a23c;
}

.status-value.success {
  color: #67c23a;
}

.status-label {
  font-size: 12px;
  color: #909399;
  margin-bottom: 10px;
}

.alarm-list {
  max-height: 120px;
  overflow-y: auto;
}

.alarm-item {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 10px;
  margin-bottom: 8px;
  border-radius: 6px;
}

.alarm-item.danger {
  background: rgba(245, 108, 108, 0.1);
  border-left: 3px solid #f56c6c;
}

.alarm-item.warning {
  background: rgba(230, 162, 60, 0.1);
  border-left: 3px solid #e6a23c;
}

.alarm-item.info {
  background: rgba(64, 158, 255, 0.1);
  border-left: 3px solid #409eff;
}

.alarm-content {
  flex: 1;
}

.alarm-title {
  font-size: 13px;
  color: #fff;
  margin-bottom: 4px;
}

.alarm-time {
  font-size: 11px;
  color: #909399;
}

.alarm-badge {
  margin-top: -10px;
}

:deep(.el-card__header) {
  background: rgba(0, 212, 255, 0.05);
  border-bottom: 1px solid rgba(0, 212, 255, 0.2);
  padding: 10px 15px;
}

:deep(.el-card__body) {
  padding: 15px;
  height: 100%;
}
</style>
