<template>
  <div class="real-time-page">
    <el-card>
      <template #header>
        <div class="card-header">
          <span>实时公交位置</span>
          <el-button type="primary" @click="refreshPositions" :loading="refreshing">
            <el-icon><Refresh /></el-icon>
            刷新位置
          </el-button>
        </div>
      </template>

      <el-row :gutter="20">
        <el-col :span="8">
          <el-card class="list-card">
            <template #header>
              <div class="list-header">
                <span>在线车辆</span>
                <el-tag type="success">{{ busPositions.length }} 辆</el-tag>
              </div>
            </template>

            <el-input
              v-model="searchKeyword"
              placeholder="搜索线路..."
              clearable
              style="margin-bottom: 16px"
            >
              <template #prefix>
                <el-icon><Search /></el-icon>
              </template>
            </el-input>

            <div class="bus-list">
              <el-collapse v-model="activeLines">
                <el-collapse-item
                  v-for="line in groupedByLine"
                  :key="line.lineId"
                  :name="line.lineId"
                >
                  <template #title>
                    <div class="line-title">
                      <el-tag type="primary" size="large">{{ line.lineName }}路</el-tag>
                      <el-tag type="info" size="small">{{ line.buses.length }} 辆在线</el-tag>
                    </div>
                  </template>
                  <div
                    v-for="bus in line.buses"
                    :key="bus.id"
                    class="bus-item"
                    :class="{ active: selectedBus?.id === bus.id }"
                    @click="selectBus(bus)"
                  >
                    <div class="bus-info">
                      <div class="bus-number">{{ bus.busNumber }}</div>
                      <div class="bus-location">
                        <el-icon :size="14"><Location /></el-icon>
                        <span>{{ bus.currentStation }}</span>
                        <el-icon :size="14" style="margin: 0 4px"><ArrowRight /></el-icon>
                        <span>{{ bus.nextStation }}</span>
                      </div>
                    </div>
                    <div class="bus-stats">
                      <el-tag type="warning" size="small">{{ bus.speed }} km/h</el-tag>
                      <el-tag type="info" size="small">{{ bus.passengers }} 人</el-tag>
                    </div>
                  </div>
                </el-collapse-item>
              </el-collapse>
            </div>
          </el-card>
        </el-col>

        <el-col :span="16">
          <el-card class="map-card">
            <template #header>
              <div class="map-header">
                <span>实时位置地图</span>
                <el-radio-group v-model="mapView" size="small">
                  <el-radio-button value="all">全部车辆</el-radio-button>
                  <el-radio-button value="line">按线路</el-radio-button>
                  <el-radio-button value="single">单辆车</el-radio-button>
                </el-radio-group>
              </div>
            </template>

            <div ref="mapRef" class="map-container"></div>

            <el-card v-if="selectedBus" class="selected-bus-info">
              <div class="bus-detail-header">
                <el-icon :size="32" color="#409eff"><Van /></el-icon>
                <div>
                  <div class="bus-detail-number">{{ selectedBus.busNumber }}</div>
                  <div class="bus-detail-line">{{ selectedBus.lineName }}路</div>
                </div>
              </div>
              <el-divider />
              <el-descriptions :column="2" border>
                <el-descriptions-item label="当前位置">{{ selectedBus.currentStation }}</el-descriptions-item>
                <el-descriptions-item label="下一站">{{ selectedBus.nextStation }}</el-descriptions-item>
                <el-descriptions-item label="当前速度">{{ selectedBus.speed }} km/h</el-descriptions-item>
                <el-descriptions-item label="载客人数">{{ selectedBus.passengers }} 人</el-descriptions-item>
                <el-descriptions-item label="经度" :span="1">{{ selectedBus.lng.toFixed(4) }}</el-descriptions-item>
                <el-descriptions-item label="纬度" :span="1">{{ selectedBus.lat.toFixed(4) }}</el-descriptions-item>
              </el-descriptions>
            </el-card>
          </el-card>
        </el-col>
      </el-row>
    </el-card>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, nextTick } from 'vue'
import * as echarts from 'echarts'
import { busLines, generateBusPositions } from '@/mock/data'

const mapRef = ref(null)
let chart = null
let updateTimer = null

const refreshing = ref(false)
const searchKeyword = ref('')
const activeLines = ref([])
const selectedBus = ref(null)
const mapView = ref('all')
const busPositions = ref([])

const groupedByLine = computed(() => {
  const groups = {}
  busPositions.value.forEach(bus => {
    if (!groups[bus.lineId]) {
      groups[bus.lineId] = {
        lineId: bus.lineId,
        lineName: bus.lineName,
        buses: []
      }
    }
    if (searchKeyword.value && !bus.lineName.includes(searchKeyword.value)) {
      return
    }
    groups[bus.lineId].buses.push(bus)
  })
  return Object.values(groups).sort((a, b) => a.lineName.localeCompare(b.lineName))
})

const initChart = () => {
  if (!mapRef.value) return
  
  chart = echarts.init(mapRef.value)
  
  updateChart()
  
  window.addEventListener('resize', () => {
    chart && chart.resize()
  })
}

const updateChart = () => {
  if (!chart) return
  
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
  
  let filteredBuses = busPositions.value
  if (mapView.value === 'line' && activeLines.value.length > 0) {
    filteredBuses = busPositions.value.filter(b => activeLines.value.includes(b.lineId))
  } else if (mapView.value === 'single' && selectedBus.value) {
    filteredBuses = [selectedBus.value]
  }
  
  filteredBuses.forEach(bus => {
    busMarkers.push({
      name: bus.busNumber,
      value: [bus.lng, bus.lat, bus.lineName, bus.currentStation, bus.speed, bus.passengers],
      symbolSize: 20,
      itemStyle: {
        color: getLineColor(bus.lineId)
      }
    })
  })
  
  const option = {
    tooltip: {
      trigger: 'item',
      formatter: (params) => {
        if (params.seriesType === 'effectScatter') {
          return `
            <div style="font-weight: bold; margin-bottom: 8px">${params.data.name}</div>
            <div>线路: ${params.data.value[2]}路</div>
            <div>当前站: ${params.data.value[3]}</div>
            <div>速度: ${params.data.value[4]} km/h</div>
            <div>载客: ${params.data.value[5]} 人</div>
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
      left: '3%',
      right: '3%',
      bottom: '3%',
      top: '3%',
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
        data: allConnections.map(conn => ({
          coords: conn.coords,
          lineStyle: {
            color: getLineColor(conn.lineName),
            width: 3,
            opacity: 0.5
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
          symbolSize: 15,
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
          brushType: 'stroke'
        },
        label: {
          show: true,
          formatter: (params) => params.data.name,
          position: 'top',
          fontSize: 10,
          color: '#333'
        }
      }
    ]
  }
  
  chart.setOption(option)
}

const getLineColor = (lineId) => {
  const colors = ['#409eff', '#67c23a', '#e6a23c', '#f56c6c', '#909399', '#00d4ff', '#ff69b4']
  const lineIndex = parseInt(lineId.replace('line_', ''))
  return colors[(lineIndex - 1) % colors.length]
}

const refreshPositions = () => {
  refreshing.value = true
  busPositions.value = generateBusPositions()
  updateChart()
  setTimeout(() => {
    refreshing.value = false
  }, 500)
}

const selectBus = (bus) => {
  selectedBus.value = bus
  mapView.value = 'single'
  updateChart()
}

onMounted(() => {
  busPositions.value = generateBusPositions()
  activeLines.value = groupedByLine.value.map(g => g.lineId)
  
  nextTick(() => {
    initChart()
  })
  
  updateTimer = setInterval(() => {
    busPositions.value = generateBusPositions()
    updateChart()
  }, 10000)
})

onUnmounted(() => {
  if (updateTimer) {
    clearInterval(updateTimer)
  }
  if (chart) {
    chart.dispose()
  }
})
</script>

<style scoped>
.real-time-page {
  height: 100%;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.list-card, .map-card {
  height: 100%;
}

.list-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.bus-list {
  max-height: 500px;
  overflow-y: auto;
}

.line-title {
  display: flex;
  align-items: center;
  gap: 12px;
}

.bus-item {
  padding: 12px;
  margin: 8px 0;
  background: #f5f7fa;
  border-radius: 8px;
  cursor: pointer;
  transition: all 0.3s;
}

.bus-item:hover {
  background: #ecf5ff;
}

.bus-item.active {
  background: #ecf5ff;
  border: 1px solid #409eff;
}

.bus-info {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.bus-number {
  font-weight: bold;
  font-size: 14px;
}

.bus-location {
  display: flex;
  align-items: center;
  font-size: 12px;
  color: #606266;
}

.bus-stats {
  display: flex;
  gap: 8px;
  margin-top: 8px;
}

.map-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.map-container {
  width: 100%;
  height: 400px;
  background: #f5f7fa;
  border-radius: 8px;
}

.selected-bus-info {
  margin-top: 20px;
}

.bus-detail-header {
  display: flex;
  align-items: center;
  gap: 16px;
}

.bus-detail-number {
  font-size: 20px;
  font-weight: bold;
  color: #303133;
}

.bus-detail-line {
  font-size: 14px;
  color: #606266;
}
</style>
