<template>
  <div class="station-query-page">
    <el-card>
      <template #header>
        <div class="card-header">
          <span>站点查询</span>
        </div>
      </template>

      <el-form :inline="true" class="search-form">
        <el-form-item label="站点名称">
          <el-input
            v-model="keyword"
            placeholder="请输入站点名称"
            clearable
            style="width: 300px"
          />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="search">
            <el-icon><Search /></el-icon>
            查询
          </el-button>
          <el-button @click="reset">
            <el-icon><Refresh /></el-icon>
            重置
          </el-button>
        </el-form-item>
      </el-form>

      <el-table :data="filteredStations" v-loading="loading" style="width: 100%">
        <el-table-column prop="name" label="站点名称" width="200">
          <template #default="scope">
            <div class="station-name-cell">
              <el-icon color="#409eff" :size="20"><Location /></el-icon>
              <span>{{ scope.row.name }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="经过线路">
          <template #default="scope">
            <div class="line-tags">
              <el-tag
                v-for="line in scope.row.lines"
                :key="line"
                type="primary"
                size="small"
                effect="plain"
                class="line-tag"
                @click="viewLineDetail(line)"
              >
                {{ line }}
              </el-tag>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="200" fixed="right">
          <template #default="scope">
            <el-button type="primary" link @click="viewDetail(scope.row)">
              <el-icon><View /></el-icon>
              查看详情
            </el-button>
            <el-button type="warning" link @click="toggleFavorite(scope.row)">
              <el-icon><Star :fill="isStationFavorite(scope.row.id) ? '#f7ba2a' : 'transparent'" /></el-icon>
              {{ isStationFavorite(scope.row.id) ? '取消收藏' : '收藏' }}
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <el-dialog v-model="detailVisible" :title="selectedStation?.name + '站 详情'" width="700px">
      <el-descriptions :column="2" border v-if="selectedStation">
        <el-descriptions-item label="站点名称">
          <el-icon color="#409eff" :size="18"><Location /></el-icon>
          <span style="margin-left: 8px">{{ selectedStation.name }}</span>
        </el-descriptions-item>
        <el-descriptions-item label="经过线路数">{{ selectedStation.lines.length }} 条</el-descriptions-item>
        <el-descriptions-item label="经度" :span="1">{{ selectedStation.lng }}</el-descriptions-item>
        <el-descriptions-item label="纬度" :span="1">{{ selectedStation.lat }}</el-descriptions-item>
      </el-descriptions>

      <el-divider>经过该站的线路</el-divider>

      <el-table :data="stationLines" style="width: 100%">
        <el-table-column prop="name" label="线路名称" width="120">
          <template #default="scope">
            <el-tag type="primary" size="large">{{ scope.row.name }}路</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="type" label="线路类型" width="100">
          <template #default="scope">
            <el-tag :type="getTypeTag(scope.row.type)" size="small">
              {{ scope.row.type }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="运行区间">
          <template #default="scope">
            {{ scope.row.firstStation }} → {{ scope.row.lastStation }}
          </template>
        </el-table-column>
        <el-table-column label="首末班时间" width="180">
          <template #default="scope">
            <el-tag type="success" size="small">{{ scope.row.firstTime }}</el-tag>
            <el-tag type="danger" size="small" style="margin-left: 5px">{{ scope.row.lastTime }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="100">
          <template #default="scope">
            <el-button type="primary" link @click="viewLineFromStation(scope.row)">
              查看详情
            </el-button>
          </template>
        </el-table-column>
      </el-table>

      <template #footer>
        <el-button @click="toggleFavorite(selectedStation)">
          <el-icon><Star :fill="selectedStation && isStationFavorite(selectedStation.id) ? '#f7ba2a' : 'transparent'" /></el-icon>
          {{ selectedStation && isStationFavorite(selectedStation.id) ? '取消收藏' : '收藏站点' }}
        </el-button>
        <el-button type="primary" @click="detailVisible = false">关闭</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="lineDetailVisible" :title="selectedLine?.name + '路 详情'" width="800px">
      <el-descriptions :column="2" border v-if="selectedLine">
        <el-descriptions-item label="线路名称">{{ selectedLine.name }}路</el-descriptions-item>
        <el-descriptions-item label="线路类型">{{ selectedLine.type }}</el-descriptions-item>
        <el-descriptions-item label="运行区间" :span="2">
          {{ selectedLine.firstStation }} → {{ selectedLine.lastStation }}
        </el-descriptions-item>
        <el-descriptions-item label="首班时间">{{ selectedLine.firstTime }}</el-descriptions-item>
        <el-descriptions-item label="末班时间">{{ selectedLine.lastTime }}</el-descriptions-item>
        <el-descriptions-item label="票价">{{ selectedLine.price }}</el-descriptions-item>
        <el-descriptions-item label="发车间隔">{{ selectedLine.interval }}</el-descriptions-item>
      </el-descriptions>
      <el-divider>途经站点</el-divider>
      <el-steps direction="vertical" :active="-1">
        <el-step
          v-for="station in selectedLine?.stations"
          :key="station.id"
          :title="station.name"
          :description="'第' + station.index + '站'"
        />
      </el-steps>
      <template #footer>
        <el-button type="primary" @click="lineDetailVisible = false">关闭</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { ElMessage } from 'element-plus'
import { stations, searchStations as searchStationsApi, getLinesByStation, getLineByName } from '@/mock/data'
import { useTransportStore } from '@/store/transport'

const store = useTransportStore()

const keyword = ref('')
const loading = ref(false)
const detailVisible = ref(false)
const lineDetailVisible = ref(false)
const selectedStation = ref(null)
const selectedLine = ref(null)
const stationLines = ref([])

const filteredStations = computed(() => {
  return searchStationsApi(keyword.value)
})

const search = () => {
  loading.value = true
  setTimeout(() => {
    loading.value = false
    store.addHistory({
      type: 'station',
      query: keyword.value || '全部站点',
      time: new Date().toLocaleString()
    })
    ElMessage.success(`查询完成，共 ${filteredStations.value.length} 个站点`)
  }, 500)
}

const reset = () => {
  keyword.value = ''
}

const viewDetail = (station) => {
  selectedStation.value = station
  stationLines.value = getLinesByStation(station.name)
  detailVisible.value = true
}

const viewLineDetail = (lineName) => {
  const line = getLineByName(lineName)
  if (line) {
    selectedLine.value = line
    lineDetailVisible.value = true
  }
}

const viewLineFromStation = (line) => {
  selectedLine.value = line
  lineDetailVisible.value = true
}

const isStationFavorite = (id) => {
  return store.isFavorite(id, 'station')
}

const toggleFavorite = (station) => {
  if (!station) return
  
  if (isStationFavorite(station.id)) {
    store.removeFavorite(station.id, 'station')
    ElMessage.success('已取消收藏')
  } else {
    const success = store.addFavorite({
      id: station.id,
      type: 'station',
      name: station.name + '站',
      detail: `经过线路: ${station.lines.join(', ')}`,
      time: new Date().toLocaleString()
    })
    if (success) {
      ElMessage.success('收藏成功')
    } else {
      ElMessage.warning('该站点已收藏')
    }
  }
}

const getTypeTag = (type) => {
  switch (type) {
    case '常规公交':
      return ''
    case '快速公交':
      return 'warning'
    case '夜班车':
      return 'danger'
    default:
      return ''
  }
}
</script>

<style scoped>
.station-query-page {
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

.station-name-cell {
  display: flex;
  align-items: center;
  gap: 8px;
}

.line-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.line-tag {
  cursor: pointer;
}

.line-tag:hover {
  transform: scale(1.05);
}
</style>
