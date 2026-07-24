<template>
  <div class="line-query-page">
    <el-card>
      <template #header>
        <div class="card-header">
          <span>公交线路查询</span>
        </div>
      </template>

      <el-form :inline="true" class="search-form">
        <el-form-item label="线路名称">
          <el-input
            v-model="keyword"
            placeholder="请输入线路名称"
            clearable
            style="width: 300px"
          />
        </el-form-item>
        <el-form-item label="线路类型">
          <el-select v-model="typeFilter" placeholder="全部类型" clearable style="width: 150px">
            <el-option label="常规公交" value="常规公交" />
            <el-option label="快速公交" value="快速公交" />
            <el-option label="夜班车" value="夜班车" />
          </el-select>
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

      <el-table :data="filteredLines" v-loading="loading" style="width: 100%">
        <el-table-column prop="name" label="线路名称" width="120">
          <template #default="scope">
            <el-tag type="primary" size="large">{{ scope.row.name }}路</el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="type" label="线路类型" width="120">
          <template #default="scope">
            <el-tag :type="getTypeTag(scope.row.type)" size="small">
              {{ scope.row.type }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="运行区间">
          <template #default="scope">
            <div class="route-direction">
              <span>{{ scope.row.firstStation }}</span>
              <el-icon color="#409eff"><Right /></el-icon>
              <span>{{ scope.row.lastStation }}</span>
            </div>
          </template>
        </el-table-column>
        <el-table-column label="首末班时间" width="180">
          <template #default="scope">
            <div class="time-info">
              <el-tag type="success" size="small">首班 {{ scope.row.firstTime }}</el-tag>
              <el-tag type="danger" size="small">末班 {{ scope.row.lastTime }}</el-tag>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="price" label="票价" width="100" />
        <el-table-column prop="interval" label="发车间隔" width="150" />
        <el-table-column label="操作" width="200" fixed="right">
          <template #default="scope">
            <el-button type="primary" link @click="viewDetail(scope.row)">
              <el-icon><View /></el-icon>
              查看详情
            </el-button>
            <el-button type="warning" link @click="toggleFavorite(scope.row)">
              <el-icon><Star :fill="isLineFavorite(scope.row.id) ? '#f7ba2a' : 'transparent'" /></el-icon>
              {{ isLineFavorite(scope.row.id) ? '取消收藏' : '收藏' }}
            </el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <el-dialog v-model="detailVisible" :title="selectedLine?.name + '路 线路详情'" width="900px">
      <el-descriptions :column="2" border v-if="selectedLine">
        <el-descriptions-item label="线路名称">{{ selectedLine.name }}路</el-descriptions-item>
        <el-descriptions-item label="线路类型">
          <el-tag :type="getTypeTag(selectedLine.type)">
            {{ selectedLine.type }}
          </el-tag>
        </el-descriptions-item>
        <el-descriptions-item label="运行区间" :span="2">
          {{ selectedLine.firstStation }} → {{ selectedLine.lastStation }}
        </el-descriptions-item>
        <el-descriptions-item label="首班时间">{{ selectedLine.firstTime }}</el-descriptions-item>
        <el-descriptions-item label="末班时间">{{ selectedLine.lastTime }}</el-descriptions-item>
        <el-descriptions-item label="票价">{{ selectedLine.price }}</el-descriptions-item>
        <el-descriptions-item label="发车间隔">{{ selectedLine.interval }}</el-descriptions-item>
      </el-descriptions>

      <el-divider>途经站点（共 {{ selectedLine?.stations?.length || 0 }} 站）</el-divider>

      <div class="station-timeline">
        <div v-for="(station, index) in selectedLine?.stations" :key="station.id" class="station-item">
          <div class="station-dot">
            <el-icon v-if="index === 0" color="#67c23a"><CircleCheck /></el-icon>
            <el-icon v-else-if="index === selectedLine.stations.length - 1" color="#f56c6c"><CircleClose /></el-icon>
            <span v-else class="dot"></span>
          </div>
          <div class="station-info">
            <div class="station-name">{{ station.name }}</div>
            <div class="station-order">第 {{ station.index }} 站</div>
          </div>
          <div class="station-line" v-if="index < (selectedLine?.stations?.length || 0) - 1"></div>
        </div>
      </div>

      <template #footer>
        <el-button @click="toggleFavorite(selectedLine)">
          <el-icon><Star :fill="selectedLine && isLineFavorite(selectedLine.id) ? '#f7ba2a' : 'transparent'" /></el-icon>
          {{ selectedLine && isLineFavorite(selectedLine.id) ? '取消收藏' : '收藏线路' }}
        </el-button>
        <el-button type="primary" @click="detailVisible = false">关闭</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { ElMessage } from 'element-plus'
import { busLines, searchLines as searchLinesApi } from '@/mock/data'
import { useTransportStore } from '@/store/transport'

const store = useTransportStore()

const keyword = ref('')
const typeFilter = ref('')
const loading = ref(false)
const detailVisible = ref(false)
const selectedLine = ref(null)

const filteredLines = computed(() => {
  let lines = searchLinesApi(keyword.value)
  
  if (typeFilter.value) {
    lines = lines.filter(line => line.type === typeFilter.value)
  }
  
  return lines
})

const search = () => {
  loading.value = true
  setTimeout(() => {
    loading.value = false
    store.addHistory({
      type: 'line',
      query: keyword.value || '全部线路',
      time: new Date().toLocaleString()
    })
    ElMessage.success(`查询完成，共 ${filteredLines.value.length} 条线路`)
  }, 500)
}

const reset = () => {
  keyword.value = ''
  typeFilter.value = ''
}

const viewDetail = (line) => {
  selectedLine.value = line
  detailVisible.value = true
}

const isLineFavorite = (id) => {
  return store.isFavorite(id, 'line')
}

const toggleFavorite = (line) => {
  if (!line) return
  
  if (isLineFavorite(line.id)) {
    store.removeFavorite(line.id, 'line')
    ElMessage.success('已取消收藏')
  } else {
    const success = store.addFavorite({
      id: line.id,
      type: 'line',
      name: line.name + '路',
      detail: `${line.firstStation} → ${line.lastStation}`,
      time: new Date().toLocaleString()
    })
    if (success) {
      ElMessage.success('收藏成功')
    } else {
      ElMessage.warning('该线路已收藏')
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
.line-query-page {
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

.route-direction {
  display: flex;
  align-items: center;
  gap: 8px;
}

.time-info {
  display: flex;
  gap: 8px;
}

.station-timeline {
  padding: 20px;
  max-height: 400px;
  overflow-y: auto;
}

.station-item {
  display: flex;
  align-items: flex-start;
  position: relative;
  padding-bottom: 0;
}

.station-dot {
  width: 30px;
  height: 30px;
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1;
  background: #fff;
}

.dot {
  width: 12px;
  height: 12px;
  border-radius: 50%;
  background: #409eff;
}

.station-info {
  margin-left: 12px;
  flex: 1;
  padding-bottom: 20px;
}

.station-name {
  font-size: 16px;
  font-weight: 500;
  color: #303133;
}

.station-order {
  font-size: 12px;
  color: #909399;
  margin-top: 4px;
}

.station-line {
  position: absolute;
  left: 15px;
  top: 30px;
  width: 2px;
  height: 40px;
  background: #dcdfe6;
}
</style>
