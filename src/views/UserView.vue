<script setup>
import { ref, onMounted, computed } from 'vue'
import request from '@/utils/request'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Delete, User, Search } from '@element-plus/icons-vue'

const tableData = ref([])
const loading = ref(false)
const searchKeyword = ref('')

const normalizeToArray = (res) => {
  if (!res) return []
  if (Array.isArray(res)) return res
  if (Array.isArray(res.records)) return res.records
  if (Array.isArray(res.list)) return res.list
  if (Array.isArray(res.rows)) return res.rows
  if (res.data && Array.isArray(res.data)) return res.data
  if (res.data && Array.isArray(res.data.records)) return res.data.records
  return []
}

const fetchUsers = async () => {
  loading.value = true
  try {
    const res = await request.get('/admin/users')
    tableData.value = normalizeToArray(res)
    if (tableData.value.length === 0) {
      ElMessage.info('当前没有可显示的用户数据（可能数据库还没有用户注册）')
    }
  } catch (e) {
    tableData.value = []
  } finally {
    loading.value = false
  }
}

const handleDelete = (row) => {
  if (row.username === 'admin') {
    ElMessage.warning('不能删除超级管理员！')
    return
  }
  ElMessageBox.confirm(
    `确定要注销用户 "${row.username}" 吗？此操作不可恢复。`,
    '危险警告',
    {
      confirmButtonText: '确定注销',
      cancelButtonText: '取消',
      type: 'error'
    }
  ).then(async () => {
    try {
      await request.delete(`/admin/users/${row.id}`)
      ElMessage.success('用户已删除')
      fetchUsers()
    } catch (e) {}
  })
}

const filteredData = computed(() => {
  if (!searchKeyword.value) return tableData.value
  const lowerKey = searchKeyword.value.toLowerCase()
  return tableData.value.filter(item =>
    (item.username && item.username.toLowerCase().includes(lowerKey)) ||
    (item.nickname && item.nickname.toLowerCase().includes(lowerKey)) ||
    (item.phone && String(item.phone).toLowerCase().includes(lowerKey)) ||
    (item.email && item.email.toLowerCase().includes(lowerKey))
  )
})

const formatRole = (role) => (role === 'ADMIN' ? '管理员' : '普通用户')

const formatDate = (dateStr) => {
  if (!dateStr) return '-'
  const date = new Date(dateStr)
  return date.toLocaleString()
}

onMounted(fetchUsers)
</script>

<template>
  <div class="page-container">
    <el-card class="box-card toolbar">
      <div style="display: flex; justify-content: space-between; align-items: center;">
        <div style="font-weight: bold; font-size: 16px;">
          <el-icon style="vertical-align: middle; margin-right: 5px;"><User /></el-icon>
          用户列表
        </div>
        <div style="display: flex; gap: 10px;">
          <el-input
            v-model="searchKeyword"
            placeholder="搜索用户名/昵称/手机号/邮箱"
            style="width: 260px"
            clearable
          >
            <template #prefix>
              <el-icon><Search /></el-icon>
            </template>
          </el-input>
          <el-button type="primary" @click="fetchUsers">刷新</el-button>
        </div>
      </div>
    </el-card>

    <el-card class="box-card" style="margin-top: 15px;">
      <el-table :data="filteredData" border stripe v-loading="loading" height="calc(100vh - 220px)">
        <el-table-column prop="id" label="ID" width="80" align="center" />

        <el-table-column label="头像" width="80" align="center">
          <template #default="scope">
            <el-avatar
              :size="40"
              :src="scope.row.avatar || 'https://cube.elemecdn.com/3/7c/3ea6beec64369c2642b92c6726f1epng.png'"
            />
          </template>
        </el-table-column>

        <el-table-column prop="username" label="用户名" width="150" />
        <el-table-column prop="nickname" label="昵称" width="150" />
        <el-table-column prop="phone" label="手机号" width="150" />
        <el-table-column prop="email" label="邮箱" min-width="200" />

        <el-table-column prop="role" label="角色" width="100" align="center">
          <template #default="scope">
            <el-tag :type="scope.row.role === 'ADMIN' ? 'danger' : 'info'">
              {{ formatRole(scope.row.role) }}
            </el-tag>
          </template>
        </el-table-column>

        <el-table-column prop="createTime" label="注册时间" min-width="180">
          <template #default="scope">
            {{ formatDate(scope.row.createTime) }}
          </template>
        </el-table-column>

        <el-table-column label="操作" width="120" align="center" fixed="right">
          <template #default="scope">
            <el-button
              type="danger"
              size="small"
              plain
              :icon="Delete"
              @click="handleDelete(scope.row)"
              :disabled="scope.row.role === 'ADMIN'"
            >
              注销
            </el-button>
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


</style>

