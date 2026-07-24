<template>
  <div class="home-page">
    <el-row :gutter="20">
      <el-col :span="16">
        <el-card class="search-card">
          <template #header>
            <span>快捷查询</span>
          </template>
          <el-tabs v-model="activeTab">
            <el-tab-pane label="线路查询" name="line">
              <el-form :inline="true" @submit.prevent="searchLine">
                <el-form-item label="线路名称">
                  <el-input
                    v-model="lineKeyword"
                    placeholder="请输入线路名称"
                    clearable
                    style="width: 300px"
                  >
                    <template #append>
                      <el-button type="primary" @click="searchLine">查询</el-button>
                    </template>
                  </el-input>
                </el-form-item>
              </el-form>
              <el-table v-if="searchLines.length > 0" :data="searchLines" style="margin-top: 20px">
                <el-table-column prop="name" label="线路名称" width="100" />
                <el-table-column prop="type" label="类型" width="100" />
                <el-table-column label="运行区间">
                  <template #default="scope">
                    {{ scope.row.firstStation }} → {{ scope.row.lastStation }}
                  </template>
                </el-table-column>
                <el-table-column label="首末班时间">
                  <template #default="scope">
                    {{ scope.row.firstTime }} - {{ scope.row.lastTime }}
                  </template>
                </el-table-column>
                <el-table-column label="操作" width="120">
                  <template #default="scope">
                    <el-button type="primary" link @click="viewLineDetail(scope.row)">查看详情</el-button>
                  </template>
                </el-table-column>
              </el-table>
              <el-empty v-else description="暂无数据，请输入关键词查询" />
            </el-tab-pane>
            <el-tab-pane label="站点查询" name="station">
              <el-form :inline="true" @submit.prevent="searchStation">
                <el-form-item label="站点名称">
                  <el-input
                    v-model="stationKeyword"
                    placeholder="请输入站点名称"
                    clearable
                    style="width: 300px"
                  >
                    <template #append>
                      <el-button type="primary" @click="searchStation">查询</el-button>
                    </template>
                  </el-input>
                </el-form-item>
              </el-form>
              <el-table v-if="searchStations.length > 0" :data="searchStations" style="margin-top: 20px">
                <el-table-column prop="name" label="站点名称" width="150" />
                <el-table-column label="经过线路">
                  <template #default="scope">
                    <el-tag v-for="line in scope.row.lines" :key="line" type="primary" size="small" style="margin-right: 5px">
                      {{ line }}
                    </el-tag>
                  </template>
                </el-table-column>
                <el-table-column label="操作" width="120">
                  <template #default="scope">
                    <el-button type="primary" link @click="viewStationDetail(scope.row)">查看详情</el-button>
                  </template>
                </el-table-column>
              </el-table>
              <el-empty v-else description="暂无数据，请输入关键词查询" />
            </el-tab-pane>
          </el-tabs>
        </el-card>
      </el-col>
      <el-col :span="8">
        <el-card class="hot-lines-card">
          <template #header>
            <span>热门线路</span>
          </template>
          <el-menu default-active="1" class="hot-lines-menu">
            <el-menu-item v-for="line in hotLines" :key="line.id" @click="viewLineDetail(line)">
              <el-icon><Bus /></el-icon>
              <span>{{ line.name }}路 - {{ line.firstStation }} → {{ line.lastStation }}</span>
            </el-menu-item>
          </el-menu>
        </el-card>
        <el-card class="quick-entry-card" style="margin-top: 20px">
          <template #header>
            <span>快捷入口</span>
          </template>
          <el-row :gutter="10">
            <el-col :span="12">
              <el-button type="primary" plain style="width: 100%; height: 60px" @click="goToTransfer">
                <el-icon :size="24"><Connection /></el-icon>
                <div style="margin-top: 5px">换乘查询</div>
              </el-button>
            </el-col>
            <el-col :span="12">
              <el-button type="success" plain style="width: 100%; height: 60px" @click="goToRealTime">
                <el-icon :size="24"><Cpu /></el-icon>
                <div style="margin-top: 5px">实时公交</div>
              </el-button>
            </el-col>
            <el-col :span="12" style="margin-top: 10px">
              <el-button type="warning" plain style="width: 100%; height: 60px" @click="goToFavorites">
                <el-icon :size="24"><Star /></el-icon>
                <div style="margin-top: 5px">我的收藏</div>
              </el-button>
            </el-col>
            <el-col :span="12" style="margin-top: 10px">
              <el-button type="danger" plain style="width: 100%; height: 60px" @click="goToDashboard">
                <el-icon :size="24"><DataAnalysis /></el-icon>
                <div style="margin-top: 5px">数据大屏</div>
              </el-button>
            </el-col>
          </el-row>
        </el-card>
      </el-col>
    </el-row>

    <el-dialog v-model="lineDetailVisible" :title="selectedLine?.name + '路 详情'" width="800px">
      <el-descriptions :column="2" border v-if="selectedLine">
        <el-descriptions-item label="线路类型">{{ selectedLine.type }}</el-descriptions-item>
        <el-descriptions-item label="票价">{{ selectedLine.price }}</el-descriptions-item>
        <el-descriptions-item label="发车时间">
          {{ selectedLine.firstTime }} - {{ selectedLine.lastTime }}
        </el-descriptions-item>
        <el-descriptions-item label="发车间隔">{{ selectedLine.interval }}</el-descriptions-item>
        <el-descriptions-item label="运行区间" :span="2">
          {{ selectedLine.firstStation }} → {{ selectedLine.lastStation }}
        </el-descriptions-item>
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
        <el-button @click="toggleFavorite">
          <el-icon><Star :fill="isLineFavorite ? '#f7ba2a' : 'transparent'" /></el-icon>
          {{ isLineFavorite ? '取消收藏' : '收藏线路' }}
        </el-button>
        <el-button type="primary" @click="lineDetailVisible = false">关闭</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="stationDetailVisible" :title="selectedStation?.name + ' 详情'" width="600px">
      <el-descriptions :column="2" border v-if="selectedStation">
        <el-descriptions-item label="站点名称">{{ selectedStation.name }}</el-descriptions-item>
        <el-descriptions-item label="经过线路">
          <el-tag v-for="line in selectedStation.lines" :key="line" type="primary" size="small" style="margin-right: 5px">
            {{ line }}
          </el-tag>
        </el-descriptions-item>
      </el-descriptions>
      <el-divider>经过该站的线路</el-divider>
      <el-table :data="stationLines" style="width: 100%">
        <el-table-column prop="name" label="线路名称" width="100" />
        <el-table-column label="运行区间">
          <template #default="scope">
            {{ scope.row.firstStation }} → {{ scope.row.lastStation }}
          </template>
        </el-table-column>
        <el-table-column label="首末班时间">
          <template #default="scope">
            {{ scope.row.firstTime }} - {{ scope.row.lastTime }}
          </template>
        </el-table-column>
      </el-table>
      <template #footer>
        <el-button @click="toggleStationFavorite">
          <el-icon><Star :fill="isStationFavorite ? '#f7ba2a' : 'transparent'" /></el-icon>
          {{ isStationFavorite ? '取消收藏' : '收藏站点' }}
        </el-button>
        <el-button type="primary" @click="stationDetailVisible = false">关闭</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { busLines, stations, searchLines as searchLinesApi, searchStations as searchStationsApi, getLinesByStation } from '@/mock/data'
import { useTransportStore } from '@/store/transport'

const router = useRouter()
const store = useTransportStore()

const activeTab = ref('line')
const lineKeyword = ref('')
const stationKeyword = ref('')
const searchLines = ref([])
const searchStations = ref([])

const lineDetailVisible = ref(false)
const stationDetailVisible = ref(false)
const selectedLine = ref(null)
const selectedStation = ref(null)
const stationLines = ref([])

const hotLines = computed(() => busLines.slice(0, 5))

const isLineFavorite = computed(() => {
  return selectedLine.value ? store.isFavorite(selectedLine.value.id, 'line') : false
})

const isStationFavorite = computed(() => {
  return selectedStation.value ? store.isFavorite(selectedStation.value.id, 'station') : false
})

const searchLine = () => {
  searchLines.value = searchLinesApi(lineKeyword.value)
  store.addHistory({
    type: 'line',
    query: lineKeyword.value,
    time: new Date().toLocaleString()
  })
}

const searchStation = () => {
  searchStations.value = searchStationsApi(stationKeyword.value)
  store.addHistory({
    type: 'station',
    query: stationKeyword.value,
    time: new Date().toLocaleString()
  })
}

const viewLineDetail = (line) => {
  selectedLine.value = line
  lineDetailVisible.value = true
}

const viewStationDetail = (station) => {
  selectedStation.value = station
  stationLines.value = getLinesByStation(station.name)
  stationDetailVisible.value = true
}

const toggleFavorite = () => {
  if (!selectedLine.value) return
  
  if (isLineFavorite.value) {
    store.removeFavorite(selectedLine.value.id, 'line')
    ElMessage.success('已取消收藏')
  } else {
    const success = store.addFavorite({
      id: selectedLine.value.id,
      type: 'line',
      name: selectedLine.value.name + '路',
      detail: `${selectedLine.value.firstStation} → ${selectedLine.value.lastStation}`,
      time: new Date().toLocaleString()
    })
    if (success) {
      ElMessage.success('收藏成功')
    } else {
      ElMessage.warning('该线路已收藏')
    }
  }
}

const toggleStationFavorite = () => {
  if (!selectedStation.value) return
  
  if (isStationFavorite.value) {
    store.removeFavorite(selectedStation.value.id, 'station')
    ElMessage.success('已取消收藏')
  } else {
    const success = store.addFavorite({
      id: selectedStation.value.id,
      type: 'station',
      name: selectedStation.value.name + '站',
      detail: `经过线路: ${selectedStation.value.lines.join(', ')}`,
      time: new Date().toLocaleString()
    })
    if (success) {
      ElMessage.success('收藏成功')
    } else {
      ElMessage.warning('该站点已收藏')
    }
  }
}

const goToTransfer = () => {
  router.push('/transfer-query')
}

const goToRealTime = () => {
  router.push('/real-time')
}

const goToFavorites = () => {
  router.push('/favorites')
}

const goToDashboard = () => {
  router.push('/dashboard')
}
</script>

<style scoped>
.home-page {
  height: 100%;
}

.search-card, .hot-lines-card, .quick-entry-card {
  height: 100%;
}

.hot-lines-menu {
  border: none;
}

.hot-lines-menu .el-menu-item {
  height: 50px;
  line-height: 50px;
}

.el-descriptions {
  margin-bottom: 20px;
}

.el-steps {
  padding: 20px;
}
</style>
