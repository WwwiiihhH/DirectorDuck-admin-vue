<script setup>
import { ref, onMounted, computed } from 'vue'
import request from '@/utils/request'
import { ElMessage } from 'element-plus'
import { DataAnalysis, Search } from '@element-plus/icons-vue'

const loading = ref(false)
const list = ref([])
const keyword = ref('')

const fetchLearningStats = async () => {
  loading.value = true
  try {
    const res = await request.get('/admin/users/learning-stats', {
      params: {
        keyword: keyword.value || undefined
      }
    })
    list.value = Array.isArray(res) ? res : []
  } catch (e) {
    list.value = []
    ElMessage.error('加载学习数据失败')
  } finally {
    loading.value = false
  }
}

const displayList = computed(() => {
  return list.value.map((item, idx) => ({
    rank: idx + 1,
    ...item
  }))
})

const formatCount = (value) => Number(value || 0).toLocaleString()
const formatRate = (value) => `${Number(value || 0).toFixed(1)}%`
const formatScore = (value) => Number(value || 0).toFixed(1)
const scoreTagType = (score) => {
  const v = Number(score || 0)
  if (v >= 80) return 'success'
  if (v >= 60) return 'warning'
  return 'danger'
}

onMounted(fetchLearningStats)
</script>

<template>
  <div class="page-container">
    <el-card class="box-card toolbar">
      <div class="toolbar-content">
        <div class="title-wrap">
          <el-icon style="vertical-align: middle; margin-right: 6px;"><DataAnalysis /></el-icon>
          用户学习数据
        </div>
        <div class="actions">
          <el-input
            v-model="keyword"
            placeholder="搜索用户名/手机号/邮箱/用户ID"
            style="width: 300px"
            clearable
            @keyup.enter="fetchLearningStats"
          >
            <template #prefix>
              <el-icon><Search /></el-icon>
            </template>
          </el-input>
          <el-button type="primary" @click="fetchLearningStats">查询</el-button>
          <el-button @click="keyword = ''; fetchLearningStats()">重置</el-button>
        </div>
      </div>
    </el-card>

    <el-card class="box-card" style="margin-top: 15px;">
      <el-table :data="displayList" border stripe v-loading="loading" height="calc(100vh - 220px)">
        <el-table-column prop="rank" label="排名" width="80" align="center" />
        <el-table-column prop="userId" label="用户ID" width="90" align="center" />
        <el-table-column prop="username" label="用户名" min-width="140" />
        <el-table-column prop="phone" label="手机号" min-width="140" />
        <el-table-column prop="email" label="邮箱" min-width="180" />

        <el-table-column prop="totalPracticeCount" label="累计刷题" width="130" align="right">
          <template #default="scope">
            {{ formatCount(scope.row.totalPracticeCount) }}
          </template>
        </el-table-column>

        <el-table-column prop="averageCorrectRate" label="正确率" width="120" align="center">
          <template #default="scope">
            <el-tag type="info">{{ formatRate(scope.row.averageCorrectRate) }}</el-tag>
          </template>
        </el-table-column>

        <el-table-column prop="predictedScore" label="预测分" width="120" align="center">
          <template #default="scope">
            <el-tag :type="scoreTagType(scope.row.predictedScore)">
              {{ formatScore(scope.row.predictedScore) }}
            </el-tag>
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
  border-radius: var(--ios-radius-xl);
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

.toolbar-content {
  display: flex;
  justify-content: space-between;
  align-items: center;
  gap: 12px;
}

.title-wrap {
  font-weight: 700;
  font-size: 18px;
  color: var(--color-heading);
  white-space: nowrap;
}

.actions {
  display: flex;
  align-items: center;
  gap: 12px;
}


</style>
