<template>
  <div class="favorites-page">
    <el-card>
      <template #header>
        <div class="card-header">
          <span>我的收藏</span>
          <el-button type="danger" plain @click="clearAll" v-if="store.favorites.length > 0">
            <el-icon><Delete /></el-icon>
            清空收藏
          </el-button>
        </div>
      </template>

      <el-tabs v-model="activeTab" class="favorites-tabs">
        <el-tab-pane label="全部" name="all">
          <el-empty v-if="store.favorites.length === 0" description="暂无收藏数据">
            <template #image>
              <el-icon :size="60" color="#909399"><Star /></el-icon>
            </template>
          </el-empty>

          <el-row :gutter="20" v-else>
            <el-col :span="12" v-for="item in store.favorites" :key="`${item.type}-${item.id}`">
              <el-card class="favorite-card" :shadow="'hover'">
                <div class="favorite-header">
                  <div class="favorite-type">
                    <el-tag :type="item.type === 'line' ? 'primary' : 'success'">
                      <el-icon v-if="item.type === 'line'"><Bus /></el-icon>
                      <el-icon v-else><Location /></el-icon>
                      <span style="margin-left: 5px">{{ item.type === 'line' ? '线路' : '站点' }}</span>
                    </el-tag>
                  </div>
                  <div class="favorite-actions">
                    <el-button type="primary" link size="small" @click="viewDetail(item)">
                      <el-icon><View /></el-icon>
                      查看
                    </el-button>
                    <el-button type="danger" link size="small" @click="removeFavorite(item)">
                      <el-icon><Delete /></el-icon>
                      取消
                    </el-button>
                  </div>
                </div>
                <div class="favorite-body">
                  <div class="favorite-name">{{ item.name }}</div>
                  <div class="favorite-detail">{{ item.detail }}</div>
                  <div class="favorite-time">
                    <el-icon :size="14"><Clock /></el-icon>
                    <span>收藏时间: {{ item.time }}</span>
                  </div>
                </div>
              </el-card>
            </el-col>
          </el-row>
        </el-tab-pane>

        <el-tab-pane label="线路收藏" name="line">
          <el-empty v-if="lineFavorites.length === 0" description="暂无线路收藏">
            <template #image>
              <el-icon :size="60" color="#909399"><Bus /></el-icon>
            </template>
          </el-empty>

          <el-table :data="lineFavorites" style="width: 100%" v-else>
            <el-table-column label="线路名称" width="200">
              <template #default="scope">
                <el-tag type="primary" size="large">{{ scope.row.name }}</el-tag>
              </template>
            </el-table-column>
            <el-table-column label="详情" prop="detail" />
            <el-table-column label="收藏时间" prop="time" width="200" />
            <el-table-column label="操作" width="200" fixed="right">
              <template #default="scope">
                <el-button type="primary" link @click="viewDetail(scope.row)">
                  <el-icon><View /></el-icon>
                  查看
                </el-button>
                <el-button type="danger" link @click="removeFavorite(scope.row)">
                  <el-icon><Delete /></el-icon>
                  取消收藏
                </el-button>
              </template>
            </el-table-column>
          </el-table>
        </el-tab-pane>

        <el-tab-pane label="站点收藏" name="station">
          <el-empty v-if="stationFavorites.length === 0" description="暂无站点收藏">
            <template #image>
              <el-icon :size="60" color="#909399"><Location /></el-icon>
            </template>
          </el-empty>

          <el-table :data="stationFavorites" style="width: 100%" v-else>
            <el-table-column label="站点名称" width="200">
              <template #default="scope">
                <div class="station-name-cell">
                  <el-icon color="#67c23a" :size="18"><Location /></el-icon>
                  <span style="margin-left: 8px; font-weight: 500">{{ scope.row.name }}</span>
                </div>
              </template>
            </el-table-column>
            <el-table-column label="经过线路" prop="detail" />
            <el-table-column label="收藏时间" prop="time" width="200" />
            <el-table-column label="操作" width="200" fixed="right">
              <template #default="scope">
                <el-button type="primary" link @click="viewDetail(scope.row)">
                  <el-icon><View /></el-icon>
                  查看
                </el-button>
                <el-button type="danger" link @click="removeFavorite(scope.row)">
                  <el-icon><Delete /></el-icon>
                  取消收藏
                </el-button>
              </template>
            </el-table-column>
          </el-table>
        </el-tab-pane>
      </el-tabs>
    </el-card>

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

    <el-dialog v-model="stationDetailVisible" :title="selectedStation?.name + '站 详情'" width="700px">
      <el-descriptions :column="2" border v-if="selectedStation">
        <el-descriptions-item label="站点名称">
          <el-icon color="#67c23a" :size="18"><Location /></el-icon>
          <span style="margin-left: 8px">{{ selectedStation.name }}</span>
        </el-descriptions-item>
        <el-descriptions-item label="经过线路数">{{ selectedStation.lines?.length || 0 }} 条</el-descriptions-item>
      </el-descriptions>
      <el-divider>经过该站的线路</el-divider>
      <el-table :data="stationLines" style="width: 100%">
        <el-table-column prop="name" label="线路名称" width="120">
          <template #default="scope">
            <el-tag type="primary" size="large">{{ scope.row.name }}路</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="运行区间">
          <template #default="scope">
            {{ scope.row.firstStation }} → {{ scope.row.lastStation }}
          </template>
        </el-table-column>
        <el-table-column label="首末班时间">
          <template #default="scope">
            <el-tag type="success" size="small">{{ scope.row.firstTime }}</el-tag>
            <el-tag type="danger" size="small" style="margin-left: 5px">{{ scope.row.lastTime }}</el-tag>
          </template>
        </el-table-column>
      </el-table>
      <template #footer>
        <el-button type="primary" @click="stationDetailVisible = false">关闭</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { ElMessage, ElMessageBox } from 'element-plus'
import { busLines, stations, getLineByName, getLinesByStation } from '@/mock/data'
import { useTransportStore } from '@/store/transport'

const store = useTransportStore()

const activeTab = ref('all')
const lineDetailVisible = ref(false)
const stationDetailVisible = ref(false)
const selectedLine = ref(null)
const selectedStation = ref(null)
const stationLines = ref([])

const lineFavorites = computed(() => {
  return store.favorites.filter(f => f.type === 'line')
})

const stationFavorites = computed(() => {
  return store.favorites.filter(f => f.type === 'station')
})

const removeFavorite = (item) => {
  ElMessageBox.confirm(
    `确定要取消收藏「${item.name}」吗？`,
    '提示',
    {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    }
  ).then(() => {
    store.removeFavorite(item.id, item.type)
    ElMessage.success('已取消收藏')
  }).catch(() => {
    // 用户取消
  })
}

const clearAll = () => {
  ElMessageBox.confirm(
    '确定要清空所有收藏吗？此操作不可恢复。',
    '警告',
    {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    }
  ).then(() => {
    while (store.favorites.length > 0) {
      const item = store.favorites[0]
      store.removeFavorite(item.id, item.type)
    }
    ElMessage.success('已清空所有收藏')
  }).catch(() => {
    // 用户取消
  })
}

const viewDetail = (item) => {
  if (item.type === 'line') {
    const lineName = item.name.replace('路', '')
    const line = getLineByName(lineName)
    if (line) {
      selectedLine.value = line
      lineDetailVisible.value = true
    }
  } else {
    const stationName = item.name.replace('站', '')
    const station = stations.find(s => s.name === stationName)
    if (station) {
      selectedStation.value = station
      stationLines.value = getLinesByStation(stationName)
      stationDetailVisible.value = true
    }
  }
}
</script>

<style scoped>
.favorites-page {
  height: 100%;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.favorites-tabs {
  margin-top: 20px;
}

.favorite-card {
  margin-bottom: 20px;
}

.favorite-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 12px;
}

.favorite-actions {
  display: flex;
  gap: 8px;
}

.favorite-body {
  padding-top: 12px;
  border-top: 1px solid #ebeef5;
}

.favorite-name {
  font-size: 16px;
  font-weight: bold;
  color: #303133;
  margin-bottom: 8px;
}

.favorite-detail {
  font-size: 14px;
  color: #606266;
  margin-bottom: 8px;
}

.favorite-time {
  font-size: 12px;
  color: #909399;
  display: flex;
  align-items: center;
  gap: 4px;
}

.station-name-cell {
  display: flex;
  align-items: center;
}
</style>
