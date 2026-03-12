<script setup>
import { ref, onMounted, reactive } from 'vue'
import request from '@/utils/request'
import { ElMessage, ElMessageBox } from 'element-plus'

const tableData = ref([])
const dialogVisible = ref(false)
const formRef = ref(null)

const form = reactive({
  title: '',
  startTime: '',
  endTime: '',
  registerDeadline: ''
})

// 验证规则
const rules = {
  title: [
    { required: true, message: '请输入模考标题', trigger: 'blur' }
  ],
  startTime: [
    { required: true, message: '请选择开始时间', trigger: 'change' }
  ],
  endTime: [
    { required: true, message: '请选择结束时间', trigger: 'change' }
  ],
  // ↓↓↓ 新增了这一段 ↓↓↓
  registerDeadline: [
    { required: true, message: '请选择报名截止时间', trigger: 'change' }
  ]
}

// 获取列表
const fetchList = async () => {
  try {
    const data = await request.get('/mock-exams')
    tableData.value = data
  } catch (e) { console.error(e) }
}

// 删除场次
const handleDelete = (row) => {
  ElMessageBox.confirm(
    `确定要删除该场次吗？\n\n标题：${row.title}\nID：${row.id}`,
    '删除模考场次',
    { type: 'warning' }
  ).then(async () => {
    try {
      await request.delete(`/admin/mock-exams/${row.id}`)
      ElMessage.success('删除成功')
      fetchList()
    } catch (e) {}
  })
}

// 提交创建
const handleClearCache = () => {
  ElMessageBox.confirm(
    'Confirm clear all cache?',
    'Clear Cache',
    { type: 'warning' }
  ).then(async () => {
    try {
      await request.post('/admin/cache/clear')
      ElMessage.success('Cache cleared')
    } catch (e) {}
  })
}

const submitForm = async () => {
  if (!formRef.value) return
  await formRef.value.validate(async (valid) => {
    if (valid) {
      try {
        await request.post('/admin/mock-exams', {
            title: form.title,
            startTime: formatDate(form.startTime),
            endTime: formatDate(form.endTime),
            registerDeadline: form.registerDeadline ? formatDate(form.registerDeadline) : null
        })
        ElMessage.success('创建成功')
        dialogVisible.value = false
        fetchList()
      } catch (e) { }
    }
  })
}

// 时间格式化工具
const formatDate = (date) => {
    if(!date) return null
    const d = new Date(date)
    const pad = (n) => n < 10 ? `0${n}` : n
    return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`
}

const formatStatus = (status) => {
    const map = { 0: '未开始', 1: '进行中', 2: '已结束' }
    return map[status] || '未知'
}

onMounted(() => fetchList())
</script>

<template>
  <div class="page-container">
    <el-card class="box-card toolbar">
      <el-button type="warning" plain style="margin-right: 12px;" @click="handleClearCache">一键清缓存</el-button>
      <el-button type="primary" @click="dialogVisible = true">新建模考场次</el-button>
    </el-card>

    <el-card class="box-card">

    <el-table :data="tableData" border style="width: 100%">
      <el-table-column prop="id" label="ID" width="60" />
      <el-table-column prop="title" label="标题" />
      <el-table-column prop="startTime" label="开始时间" />
    <el-table-column prop="endTime" label="结束时间" />
    <el-table-column label="状态" width="100">
      <template #default="scope">
         <el-tag>{{ formatStatus(scope.row.status) }}</el-tag>
      </template>
    </el-table-column>
    <el-table-column label="操作" width="120" align="center">
      <template #default="scope">
        <el-button type="danger" size="small" plain @click="handleDelete(scope.row)">删除</el-button>
      </template>
    </el-table-column>
      </el-table>
    </el-card>

    <el-dialog v-model="dialogVisible" title="创建模考" width="500px">
      <el-form :model="form" :rules="rules" ref="formRef" label-width="100px">
        <el-form-item label="标题" prop="title">
          <el-input v-model="form.title" placeholder="例如：2026年国考第一季" />
        </el-form-item>
        
        <el-form-item label="开始时间" prop="startTime">
          <el-date-picker v-model="form.startTime" type="datetime" style="width: 100%" placeholder="考试开始时间" />
        </el-form-item>

        <el-form-item label="结束时间" prop="endTime">
          <el-date-picker v-model="form.endTime" type="datetime" style="width: 100%" placeholder="考试自动收卷时间" />
        </el-form-item>

        <el-form-item label="报名截止" prop="registerDeadline">
          <el-date-picker 
            v-model="form.registerDeadline" 
            type="datetime" 
            style="width: 100%" 
            placeholder="请选择报名截止时间" 
          />
        </el-form-item>
        </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="submitForm">确定</el-button>
      </template>
    </el-dialog>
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
  padding: 16px;
}

.box-card:hover {
  box-shadow: var(--ios-shadow-lg);
}

.toolbar {
  margin-bottom: 16px;
}



/* 对话框悬浮质感 */
:deep(.el-dialog) {
  background: rgba(255, 255, 255, 0.9);
  backdrop-filter: blur(40px);
  -webkit-backdrop-filter: blur(40px);
  border-radius: var(--ios-radius-xl);
  box-shadow: var(--ios-shadow-lg);
  border: 1px solid rgba(255, 255, 255, 0.5);
}
:deep(.el-dialog__header) {
  padding-bottom: 20px;
  border-bottom: 1px solid rgba(0,0,0,0.05);
}
</style>
