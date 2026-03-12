<script setup>
import { ref, onMounted } from 'vue'
import request from '@/utils/request'
import { ElMessage } from 'element-plus'
import { Search, Refresh, Trophy } from '@element-plus/icons-vue'

const loading = ref(false)
const tableData = ref([])
const sessions = ref([])

const query = ref({
  sessionId: '',
  keyword: ''
})

const fetchSessions = async () => {
  try {
    const res = await request.get('/mock-exams')
    sessions.value = Array.isArray(res) ? res : []
  } catch (e) {
    sessions.value = []
  }
}

const fetchResults = async () => {
  loading.value = true
  try {
    const params = {}
    if (query.value.sessionId) params.sessionId = query.value.sessionId
    if (query.value.keyword) params.keyword = query.value.keyword
    const res = await request.get('/admin/mock-exams/results', { params })
    tableData.value = Array.isArray(res) ? res : []
    if (tableData.value.length === 0) {
      ElMessage.info('暂无成绩数据')
    }
  } catch (e) {
    tableData.value = []
  } finally {
    loading.value = false
  }
}

const formatDate = (dateStr) => {
  if (!dateStr) return '-'
  const d = new Date(dateStr)
  return d.toLocaleString()
}

onMounted(async () => {
  await fetchSessions()
  fetchResults()
})
</script>

<template>
  <div class="page-container">
    <el-card class="box-card toolbar">
      <div class="toolbar-row">
        <div class="toolbar-title">
          <el-icon style="vertical-align: middle; margin-right: 6px;"><Trophy /></el-icon>
          模考成绩
        </div>
        <div class="toolbar-actions">
          <el-select v-model="query.sessionId" placeholder="全部场次" clearable style="width: 220px">
            <el-option
              v-for="s in sessions"
              :key="s.id"
              :label="s.title"
              :value="s.id"
            />
          </el-select>
          <el-input
            v-model="query.keyword"
            placeholder="按用户名搜索"
            style="width: 220px"
            clearable
          >
            <template #prefix>
              <el-icon><Search /></el-icon>
            </template>
          </el-input>
          <el-button type="primary" :icon="Search" @click="fetchResults">查询</el-button>
          <el-button :icon="Refresh" @click="fetchResults">刷新</el-button>
        </div>
      </div>
    </el-card>

    <el-card class="box-card" style="margin-top: 15px;">
      <el-table :data="tableData" border stripe v-loading="loading" height="calc(100vh - 220px)">
        <el-table-column prop="id" label="ID" width="70" align="center" />
        <el-table-column label="场次" min-width="220">
          <template #default="scope">
            <div>{{ scope.row.sessionTitle || '-' }}</div>
            <div style="color:#909399; font-size:12px;">ID: {{ scope.row.sessionId }}</div>
          </template>
        </el-table-column>
        <el-table-column label="用户" width="160">
          <template #default="scope">
            <div>{{ scope.row.username || '-' }}</div>
            <div style="color:#909399; font-size:12px;">ID: {{ scope.row.userId ?? '-' }}</div>
          </template>
        </el-table-column>
        <el-table-column label="正确/总题" width="120" align="center">
          <template #default="scope">
            {{ scope.row.correctCount ?? 0 }} / {{ scope.row.totalQuestions ?? 0 }}
          </template>
        </el-table-column>
        <el-table-column prop="score" label="分数" width="100" align="center" />
        <el-table-column label="提交时间" width="180">
          <template #default="scope">
            {{ formatDate(scope.row.submittedAt) }}
          </template>
        </el-table-column>
      </el-table>
    </el-card>
  </div>
</template>

<style scoped>
.page-container {
  padding: 16px;
  background: transparent;
  min-height: 100%;
}

.box-card {
  background: var(--ios-glass-bg);
  backdrop-filter: var(--ios-glass-filter);
  -webkit-backdrop-filter: var(--ios-glass-filter);
  border-radius: var(--ios-radius-lg);
  border: var(--ios-glass-border);
  box-shadow: var(--ios-shadow-md);
  transition: var(--ios-transition);
}

.box-card:hover {
  box-shadow: var(--ios-shadow-lg);
}

.toolbar {
  padding: 16px 20px;
}

.toolbar-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.toolbar-title {
  font-weight: 700;
  font-size: 18px;
  color: var(--color-heading);
}

.toolbar-actions {
  display: flex;
  gap: 12px;
  align-items: center;
}


</style>
