<template>
  <div class="transfer-query-page">
    <el-card>
      <template #header>
        <div class="card-header">
          <span>换乘方案查询</span>
        </div>
      </template>

      <el-form :model="queryForm" :inline="true" class="search-form">
        <el-form-item label="起点站">
          <el-select
            v-model="queryForm.startStation"
            placeholder="请选择起点站"
            filterable
            clearable
            style="width: 200px"
          >
            <el-option
              v-for="station in allStations"
              :key="station.id"
              :label="station.name"
              :value="station.name"
            />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" link circle @click="swapStations">
            <el-icon :size="20"><Switch /></el-icon>
          </el-button>
        </el-form-item>
        <el-form-item label="终点站">
          <el-select
            v-model="queryForm.endStation"
            placeholder="请选择终点站"
            filterable
            clearable
            style="width: 200px"
          >
            <el-option
              v-for="station in allStations"
              :key="station.id"
              :label="station.name"
              :value="station.name"
            />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="search" :loading="loading">
            <el-icon><Search /></el-icon>
            查询换乘
          </el-button>
          <el-button @click="reset">
            <el-icon><Refresh /></el-icon>
            重置
          </el-button>
        </el-form-item>
      </el-form>

      <el-divider v-if="results.length > 0">换乘方案</el-divider>

      <el-empty v-else-if="!loading && results.length === 0 && !hasSearched" description="请选择起点和终点进行换乘查询">
        <template #image>
          <el-icon :size="60" color="#909399"><Connection /></el-icon>
        </template>
      </el-empty>

      <el-empty v-else-if="!loading && results.length === 0 && hasSearched" description="未找到可用的换乘方案">
        <template #image>
          <el-icon :size="60" color="#909399"><Warning /></el-icon>
        </template>
      </el-empty>

      <el-row :gutter="20" v-if="results.length > 0">
        <el-col :span="24" v-for="(result, index) in results" :key="index">
          <el-card class="result-card" :shadow="'hover'">
            <div class="result-header">
              <div class="result-type">
                <el-tag :type="result.type === 'direct' ? 'success' : 'warning'" size="large">
                  {{ result.type === 'direct' ? '直达' : '换乘' }}
                </el-tag>
                <span class="transfer-count">
                  {{ result.transfers === 0 ? '无需换乘' : '换乘 ' + result.transfers + ' 次' }}
                </span>
              </div>
              <div class="result-info">
                <el-tag type="info">预计时间: {{ result.duration }} 分钟</el-tag>
              </div>
            </div>

            <div class="route-detail">
              <template v-if="result.type === 'direct'">
                <div v-for="(line, idx) in result.lines" :key="idx" class="direct-line">
                  <div class="line-info">
                    <el-tag type="primary" size="large">{{ line.line.name }}路</el-tag>
                    <span class="line-route">
                      {{ line.startStation }} → {{ line.endStation }}
                    </span>
                    <el-tag type="info" size="small">
                      {{ line.stationCount }} 站
                    </el-tag>
                  </div>
                  <div class="line-stations" v-if="expandedLines.includes(`${index}-${idx}`)">
                    <el-steps direction="vertical" :active="-1">
                      <el-step
                        v-for="(station, sIdx) in line.line.stations.slice(
                          line.line.stations.findIndex(s => s.name === line.startStation),
                          line.line.stations.findIndex(s => s.name === line.endStation) + 1
                        )"
                        :key="station.id"
                        :title="station.name"
                        :description="'第' + (sIdx + 1) + '站'"
                      />
                    </el-steps>
                  </div>
                  <el-button type="primary" link @click="toggleLineExpand(index, idx)">
                    {{ expandedLines.includes(`${index}-${idx}`) ? '收起详情' : '展开详情' }}
                  </el-button>
                </div>
              </template>

              <template v-else>
                <div v-for="(route, routeIdx) in result.routes" :key="routeIdx" class="transfer-route">
                  <div class="transfer-route-header">
                    <span class="route-label">方案 {{ routeIdx + 1 }}</span>
                  </div>
                  
                  <div class="transfer-route-detail">
                    <div class="route-segments">
                      <div class="route-segment" v-for="(startLine, sIdx) in route.startLines" :key="sIdx">
                        <div class="segment-info">
                          <el-icon color="#67c23a"><CircleCheck /></el-icon>
                          <span class="segment-station">{{ startLine.startStation }}</span>
                        </div>
                        <div class="segment-line">
                          <el-tag type="primary" size="large">{{ startLine.line.name }}路</el-tag>
                          <el-tag type="info" size="small">
                            {{ startLine.stationCount }} 站
                          </el-tag>
                        </div>
                      </div>

                      <div class="transfer-point">
                        <el-icon color="#e6a23c"><Share /></el-icon>
                        <span class="transfer-station">换乘站: {{ route.transferStation }}</span>
                      </div>

                      <div class="route-segment" v-for="(endLine, eIdx) in route.endLines" :key="eIdx">
                        <div class="segment-line">
                          <el-tag type="primary" size="large">{{ endLine.line.name }}路</el-tag>
                          <el-tag type="info" size="small">
                            {{ endLine.stationCount }} 站
                          </el-tag>
                        </div>
                        <div class="segment-info">
                          <span class="segment-station">{{ endLine.endStation }}</span>
                          <el-icon color="#f56c6c"><CircleClose /></el-icon>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </template>
            </div>
          </el-card>
        </el-col>
      </el-row>
    </el-card>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { ElMessage } from 'element-plus'
import { stations, findTransferRoutes } from '@/mock/data'
import { useTransportStore } from '@/store/transport'

const store = useTransportStore()

const allStations = computed(() => stations)

const queryForm = ref({
  startStation: '',
  endStation: ''
})

const loading = ref(false)
const hasSearched = ref(false)
const results = ref([])
const expandedLines = ref([])

const swapStations = () => {
  const temp = queryForm.value.startStation
  queryForm.value.startStation = queryForm.value.endStation
  queryForm.value.endStation = temp
}

const search = () => {
  if (!queryForm.value.startStation || !queryForm.value.endStation) {
    ElMessage.warning('请选择起点站和终点站')
    return
  }
  
  if (queryForm.value.startStation === queryForm.value.endStation) {
    ElMessage.warning('起点站和终点站不能相同')
    return
  }

  loading.value = true
  
  setTimeout(() => {
    results.value = findTransferRoutes(queryForm.value.startStation, queryForm.value.endStation)
    loading.value = false
    hasSearched.value = true
    
    store.addHistory({
      type: 'transfer',
      query: `${queryForm.value.startStation} → ${queryForm.value.endStation}`,
      time: new Date().toLocaleString()
    })
    
    if (results.value.length > 0) {
      ElMessage.success(`查询完成，共找到 ${results.value.length} 种换乘方案`)
    } else {
      ElMessage.warning('未找到可用的换乘方案')
    }
  }, 1000)
}

const reset = () => {
  queryForm.value.startStation = ''
  queryForm.value.endStation = ''
  results.value = []
  hasSearched.value = false
  expandedLines.value = []
}

const toggleLineExpand = (resultIndex, lineIndex) => {
  const key = `${resultIndex}-${lineIndex}`
  const index = expandedLines.value.indexOf(key)
  if (index > -1) {
    expandedLines.value.splice(index, 1)
  } else {
    expandedLines.value.push(key)
  }
}
</script>

<style scoped>
.transfer-query-page {
  height: 100%;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.search-form {
  margin-bottom: 20px;
}

.result-card {
  margin-bottom: 20px;
}

.result-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 16px;
}

.result-type {
  display: flex;
  align-items: center;
  gap: 12px;
}

.transfer-count {
  color: #606266;
  font-size: 14px;
}

.route-detail {
  margin-top: 16px;
}

.direct-line {
  padding: 12px;
  background: #f5f7fa;
  border-radius: 8px;
  margin-bottom: 12px;
}

.line-info {
  display: flex;
  align-items: center;
  gap: 12px;
}

.line-route {
  color: #606266;
}

.line-stations {
  margin-top: 12px;
  padding: 12px;
  background: #fff;
  border-radius: 4px;
}

.transfer-route {
  padding: 16px;
  background: #f5f7fa;
  border-radius: 8px;
  margin-bottom: 16px;
}

.transfer-route-header {
  margin-bottom: 12px;
}

.route-label {
  font-weight: bold;
  color: #409eff;
}

.route-segments {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.route-segment {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 8px 12px;
  background: #fff;
  border-radius: 4px;
}

.segment-info {
  display: flex;
  align-items: center;
  gap: 8px;
}

.segment-station {
  font-weight: 500;
}

.segment-line {
  display: flex;
  align-items: center;
  gap: 8px;
}

.transfer-point {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 8px;
  color: #e6a23c;
}

.transfer-station {
  font-weight: 500;
}
</style>
