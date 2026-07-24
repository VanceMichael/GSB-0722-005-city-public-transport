<template>
  <div class="history-page">
    <el-card>
      <template #header>
        <div class="card-header">
          <span>历史查询</span>
          <el-button type="danger" plain @click="clearAll" v-if="store.history.length > 0">
            <el-icon><Delete /></el-icon>
            清空历史
          </el-button>
        </div>
      </template>

      <el-tabs v-model="activeTab" class="history-tabs">
        <el-tab-pane label="全部记录" name="all">
          <el-empty v-if="store.history.length === 0" description="暂无历史查询记录">
            <template #image>
              <el-icon :size="60" color="#909399"><Clock /></el-icon>
            </template>
          </el-empty>

          <el-timeline v-else>
            <el-timeline-item
              v-for="(item, index) in store.history"
              :key="index"
              :type="getTimelineType(item.type)"
              :timestamp="item.time"
              placement="top"
            >
              <el-card class="history-card" :shadow="'hover'">
                <div class="history-item">
                  <div class="history-type">
                    <el-tag :type="getTagType(item.type)" size="small">
                      <el-icon><View /></el-icon>
                      <span style="margin-left: 4px">{{ getTypeLabel(item.type) }}</span>
                    </el-tag>
                  </div>
                  <div class="history-content">
                    <div class="history-query">{{ item.query }}</div>
                  </div>
                  <div class="history-actions">
                    <el-button type="primary" link size="small" @click="requery(item)">
                      <el-icon><Refresh /></el-icon>
                      重新查询
                    </el-button>
                    <el-button type="danger" link size="small" @click="removeHistory(index)">
                      <el-icon><Delete /></el-icon>
                      删除
                    </el-button>
                  </div>
                </div>
              </el-card>
            </el-timeline-item>
          </el-timeline>
        </el-tab-pane>

        <el-tab-pane label="线路查询" name="line">
          <el-empty v-if="lineHistory.length === 0" description="暂无线路查询记录">
            <template #image>
              <el-icon :size="60" color="#909399"><Bus /></el-icon>
            </template>
          </el-empty>

          <el-table :data="lineHistory" style="width: 100%" v-else>
            <el-table-column label="查询内容" prop="query">
              <template #default="scope">
                <div class="query-content">
                  <el-icon color="#409eff"><Search /></el-icon>
                  <span style="margin-left: 8px">{{ scope.row.query }}</span>
                </div>
              </template>
            </el-table-column>
            <el-table-column label="查询时间" prop="time" width="200" />
            <el-table-column label="操作" width="200" fixed="right">
              <template #default="scope">
                <el-button type="primary" link @click="requery(scope.row)">
                  <el-icon><Refresh /></el-icon>
                  重新查询
                </el-button>
                <el-button type="danger" link @click="removeHistoryByItem(scope.row)">
                  <el-icon><Delete /></el-icon>
                  删除
                </el-button>
              </template>
            </el-table-column>
          </el-table>
        </el-tab-pane>

        <el-tab-pane label="站点查询" name="station">
          <el-empty v-if="stationHistory.length === 0" description="暂无站点查询记录">
            <template #image>
              <el-icon :size="60" color="#909399"><Location /></el-icon>
            </template>
          </el-empty>

          <el-table :data="stationHistory" style="width: 100%" v-else>
            <el-table-column label="查询内容" prop="query">
              <template #default="scope">
                <div class="query-content">
                  <el-icon color="#67c23a"><Search /></el-icon>
                  <span style="margin-left: 8px">{{ scope.row.query }}</span>
                </div>
              </template>
            </el-table-column>
            <el-table-column label="查询时间" prop="time" width="200" />
            <el-table-column label="操作" width="200" fixed="right">
              <template #default="scope">
                <el-button type="primary" link @click="requery(scope.row)">
                  <el-icon><Refresh /></el-icon>
                  重新查询
                </el-button>
                <el-button type="danger" link @click="removeHistoryByItem(scope.row)">
                  <el-icon><Delete /></el-icon>
                  删除
                </el-button>
              </template>
            </el-table-column>
          </el-table>
        </el-tab-pane>

        <el-tab-pane label="换乘查询" name="transfer">
          <el-empty v-if="transferHistory.length === 0" description="暂无换乘查询记录">
            <template #image>
              <el-icon :size="60" color="#909399"><Connection /></el-icon>
            </template>
          </el-empty>

          <el-table :data="transferHistory" style="width: 100%" v-else>
            <el-table-column label="查询内容" prop="query">
              <template #default="scope">
                <div class="query-content">
                  <el-icon color="#e6a23c"><Connection /></el-icon>
                  <span style="margin-left: 8px">{{ scope.row.query }}</span>
                </div>
              </template>
            </el-table-column>
            <el-table-column label="查询时间" prop="time" width="200" />
            <el-table-column label="操作" width="200" fixed="right">
              <template #default="scope">
                <el-button type="primary" link @click="requery(scope.row)">
                  <el-icon><Refresh /></el-icon>
                  重新查询
                </el-button>
                <el-button type="danger" link @click="removeHistoryByItem(scope.row)">
                  <el-icon><Delete /></el-icon>
                  删除
                </el-button>
              </template>
            </el-table-column>
          </el-table>
        </el-tab-pane>
      </el-tabs>
    </el-card>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage, ElMessageBox } from 'element-plus'
import { useTransportStore } from '@/store/transport'

const router = useRouter()
const store = useTransportStore()

const activeTab = ref('all')

const lineHistory = computed(() => {
  return store.history.filter(h => h.type === 'line')
})

const stationHistory = computed(() => {
  return store.history.filter(h => h.type === 'station')
})

const transferHistory = computed(() => {
  return store.history.filter(h => h.type === 'transfer')
})

const getTypeLabel = (type) => {
  const labels = {
    line: '线路查询',
    station: '站点查询',
    transfer: '换乘查询'
  }
  return labels[type] || '查询'
}

const getTagType = (type) => {
  const types = {
    line: 'primary',
    station: 'success',
    transfer: 'warning'
  }
  return types[type] || ''
}

const getTimelineType = (type) => {
  const types = {
    line: 'primary',
    station: 'success',
    transfer: 'warning'
  }
  return types[type] || ''
}

const removeHistory = (index) => {
  ElMessageBox.confirm(
    '确定要删除这条历史记录吗？',
    '提示',
    {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    }
  ).then(() => {
    store.history.splice(index, 1)
    localStorage.setItem('history', JSON.stringify(store.history))
    ElMessage.success('已删除')
  }).catch(() => {
    // 用户取消
  })
}

const removeHistoryByItem = (item) => {
  const index = store.history.findIndex(h => 
    h.query === item.query && h.type === item.type && h.time === item.time
  )
  if (index > -1) {
    removeHistory(index)
  }
}

const clearAll = () => {
  ElMessageBox.confirm(
    '确定要清空所有历史查询记录吗？此操作不可恢复。',
    '警告',
    {
      confirmButtonText: '确定',
      cancelButtonText: '取消',
      type: 'warning'
    }
  ).then(() => {
    store.clearHistory()
    ElMessage.success('已清空所有历史记录')
  }).catch(() => {
    // 用户取消
  })
}

const requery = (item) => {
  if (item.type === 'line') {
    router.push('/line-query')
  } else if (item.type === 'station') {
    router.push('/station-query')
  } else if (item.type === 'transfer') {
    router.push('/transfer-query')
  }
  ElMessage.info(`已跳转到 ${getTypeLabel(item.type)} 页面`)
}
</script>

<style scoped>
.history-page {
  height: 100%;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.history-tabs {
  margin-top: 20px;
}

.history-card {
  margin-bottom: 0;
}

.history-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.history-type {
  flex-shrink: 0;
}

.history-content {
  flex: 1;
  margin: 0 20px;
}

.history-query {
  font-size: 14px;
  color: #303133;
}

.history-actions {
  flex-shrink: 0;
  display: flex;
  gap: 8px;
}

.query-content {
  display: flex;
  align-items: center;
}
</style>
