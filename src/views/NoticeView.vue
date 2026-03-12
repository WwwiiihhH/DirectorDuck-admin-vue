<script setup>
import { ref, reactive, computed, onMounted } from 'vue'
import request from '@/utils/request'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Search, Refresh, Bell, View, Plus, Delete } from '@element-plus/icons-vue'

const loading = ref(false)
const tableData = ref([])
const allCategories = ref([])

const searchKeyword = ref('')
const category = ref('')

const detailVisible = ref(false)
const currentNotice = ref(null)

const addVisible = ref(false)
const addFormRef = ref(null)
const addForm = reactive({
  title: '',
  category: '',
  publishTime: '',
  recruitCount: null,
  positionCount: null,
  applyTime: '',
  paymentTime: '',
  admitCardTime: '',
  examTime: '',
  content: '',
  attachmentUrl: '',
  imageUrl: ''
})

const addRules = {
  title: [{ required: true, message: '请输入公告标题', trigger: 'blur' }],
  category: [{ required: true, message: '请输入公告分类', trigger: 'blur' }]
}

const updateCategoryOptions = (list) => {
  const set = new Set()
  list.forEach(item => {
    if (item?.category) set.add(item.category)
  })
  allCategories.value = Array.from(set)
}

const fetchAll = async () => {
  loading.value = true
  try {
    const res = await request.get('/notices')
    tableData.value = Array.isArray(res) ? res : []
    updateCategoryOptions(tableData.value)
    if (tableData.value.length === 0) {
      ElMessage.info('当前没有公告数据')
    }
  } catch (e) {
    tableData.value = []
  } finally {
    loading.value = false
  }
}

const handleQuery = async () => {
  loading.value = true
  try {
    let res = []
    if (category.value) {
      const cat = encodeURIComponent(category.value)
      res = await request.get(`/notices/category/${cat}`)
      if (searchKeyword.value) {
        const key = searchKeyword.value.toLowerCase()
        res = res.filter(item => (item.title || '').toLowerCase().includes(key))
      }
    } else if (searchKeyword.value) {
      res = await request.get('/notices/search', { params: { title: searchKeyword.value } })
    } else {
      res = await request.get('/notices')
    }
    tableData.value = Array.isArray(res) ? res : []
  } catch (e) {
    tableData.value = []
    ElMessage.error('查询公告失败')
  } finally {
    loading.value = false
  }
}

const submitAdd = async () => {
  if (!addFormRef.value) return
  await addFormRef.value.validate(async (valid) => {
    if (!valid) return
    try {
      await request.post('/admin/notices', addForm)
      ElMessage.success('公告已新增')
      addVisible.value = false
      addFormRef.value.resetFields()
      fetchAll()
    } catch (e) {}
  })
}

const handleDelete = (row) => {
  ElMessageBox.confirm(
    '确定要删除该公告吗？删除后不可恢复。',
    '删除公告',
    { type: 'error' }
  ).then(async () => {
    try {
      await request.delete(`/admin/notices/${row.id}`)
      ElMessage.success('公告已删除')
      fetchAll()
    } catch (e) {}
  })
}

const openDetail = (row) => {
  currentNotice.value = row
  detailVisible.value = true
}

const formatDate = (dateStr) => {
  if (!dateStr) return '-'
  const d = new Date(dateStr)
  if (Number.isNaN(d.getTime())) return dateStr
  return d.toLocaleString()
}

const hasImage = (url) => !!(url && url.trim())

const filteredCount = computed(() => tableData.value.length)

onMounted(fetchAll)
</script>

<template>
  <div class="page-container">
    <el-card class="box-card toolbar">
      <div class="toolbar-row">
        <div class="toolbar-title">
          <el-icon style="vertical-align: middle; margin-right: 6px;"><Bell /></el-icon>
          公告管理
          <span class="count">（共 {{ filteredCount }} 条）</span>
        </div>
        <div class="toolbar-actions">
          <el-select v-model="category" placeholder="全部分类" clearable style="width: 160px">
            <el-option v-for="c in allCategories" :key="c" :label="c" :value="c" />
          </el-select>
          <el-input
            v-model="searchKeyword"
            placeholder="按标题搜索"
            style="width: 220px"
            clearable
          >
            <template #prefix>
              <el-icon><Search /></el-icon>
            </template>
          </el-input>
          <el-button type="primary" :icon="Search" @click="handleQuery">查询</el-button>
          <el-button :icon="Refresh" @click="fetchAll">刷新</el-button>
          <el-button type="success" :icon="Plus" @click="addVisible = true">新增公告</el-button>
        </div>
      </div>
    </el-card>

    <el-card class="box-card" style="margin-top: 15px;">
      <el-table :data="tableData" border stripe v-loading="loading" height="calc(100vh - 220px)">
        <el-table-column prop="id" label="ID" width="70" align="center" />
        <el-table-column prop="title" label="标题" min-width="260" show-overflow-tooltip />
        <el-table-column prop="category" label="分类" width="140" />
        <el-table-column prop="publishTime" label="发布时间" width="180">
          <template #default="scope">
            {{ formatDate(scope.row.publishTime) }}
          </template>
        </el-table-column>
        <el-table-column label="图片" width="90" align="center">
          <template #default="scope">
            <el-tag v-if="hasImage(scope.row.imageUrl)" type="success">有图</el-tag>
            <span v-else style="color:#c0c4cc;">-</span>
          </template>
        </el-table-column>
        <el-table-column label="招录/岗位" width="120" align="center">
          <template #default="scope">
            {{ scope.row.recruitCount ?? '-' }} / {{ scope.row.positionCount ?? '-' }}
          </template>
        </el-table-column>
        <el-table-column label="操作" width="140" align="center" fixed="right">
          <template #default="scope">
            <el-button size="small" type="primary" plain :icon="View" @click="openDetail(scope.row)">详情</el-button>
            <el-button size="small" type="danger" plain :icon="Delete" @click="handleDelete(scope.row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <el-dialog v-model="addVisible" title="新增公告" width="720px">
      <el-form :model="addForm" :rules="addRules" ref="addFormRef" label-width="110px">
        <el-form-item label="标题" prop="title">
          <el-input v-model="addForm.title" placeholder="请输入标题" />
        </el-form-item>
        <el-form-item label="分类" prop="category">
          <el-input v-model="addForm.category" placeholder="请输入分类" />
        </el-form-item>
        <el-form-item label="发布时间" prop="publishTime">
          <el-date-picker
            v-model="addForm.publishTime"
            type="datetime"
            value-format="YYYY-MM-DD HH:mm:ss"
            placeholder="选择发布时间"
            style="width: 100%"
          />
        </el-form-item>
        <el-row :gutter="12">
          <el-col :span="12">
            <el-form-item label="招录人数">
              <el-input v-model.number="addForm.recruitCount" type="number" />
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="岗位数量">
              <el-input v-model.number="addForm.positionCount" type="number" />
            </el-form-item>
          </el-col>
        </el-row>
        <el-form-item label="报名时间">
          <el-input v-model="addForm.applyTime" placeholder="例如：2026-02-01 ~ 2026-02-10" />
        </el-form-item>
        <el-form-item label="缴费时间">
          <el-input v-model="addForm.paymentTime" placeholder="例如：2026-02-15" />
        </el-form-item>
        <el-form-item label="准考证打印">
          <el-input v-model="addForm.admitCardTime" placeholder="例如：2026-03-01" />
        </el-form-item>
        <el-form-item label="考试时间">
          <el-input v-model="addForm.examTime" placeholder="例如：2026-03-10" />
        </el-form-item>
        <el-form-item label="内容">
          <el-input v-model="addForm.content" type="textarea" :rows="4" />
        </el-form-item>
        <el-form-item label="附件链接">
          <el-input v-model="addForm.attachmentUrl" />
        </el-form-item>
        <el-form-item label="图片链接">
          <el-input v-model="addForm.imageUrl" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="addVisible = false">取消</el-button>
        <el-button type="primary" @click="submitAdd">提交</el-button>
      </template>
    </el-dialog>

    <el-dialog v-model="detailVisible" title="公告详情" width="700px">
      <el-descriptions v-if="currentNotice" border :column="1" direction="vertical">
        <el-descriptions-item label="标题">{{ currentNotice.title }}</el-descriptions-item>
        <el-descriptions-item label="分类">{{ currentNotice.category }}</el-descriptions-item>
        <el-descriptions-item label="发布时间">{{ currentNotice.publishTime || '-' }}</el-descriptions-item>
        <el-descriptions-item label="招录/岗位">
          {{ currentNotice.recruitCount ?? '-' }} / {{ currentNotice.positionCount ?? '-' }}
        </el-descriptions-item>
        <el-descriptions-item label="报名时间">{{ currentNotice.applyTime || '-' }}</el-descriptions-item>
        <el-descriptions-item label="缴费时间">{{ currentNotice.paymentTime || '-' }}</el-descriptions-item>
        <el-descriptions-item label="准考证打印">{{ currentNotice.admitCardTime || '-' }}</el-descriptions-item>
        <el-descriptions-item label="考试时间">{{ currentNotice.examTime || '-' }}</el-descriptions-item>
        <el-descriptions-item label="图片">
          <el-image
            v-if="hasImage(currentNotice.imageUrl)"
            :src="currentNotice.imageUrl"
            :preview-src-list="[currentNotice.imageUrl]"
            preview-teleported
            fit="cover"
            style="max-width: 100%; border-radius: 8px;"
          />
          <span v-else style="color:#c0c4cc;">无</span>
        </el-descriptions-item>
        <el-descriptions-item label="附件">
          <el-link v-if="currentNotice.attachmentUrl" :href="currentNotice.attachmentUrl" target="_blank">
            查看附件
          </el-link>
          <span v-else style="color:#c0c4cc;">无</span>
        </el-descriptions-item>
        <el-descriptions-item label="内容">
          <div style="white-space: pre-wrap;">{{ currentNotice.content || '-' }}</div>
        </el-descriptions-item>
      </el-descriptions>
      <template #footer>
        <el-button @click="detailVisible = false">关闭</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<style scoped>
.page-container { padding: 10px; }
.box-card { border-radius: 8px; }
.toolbar-row { display: flex; align-items: center; justify-content: space-between; }
.toolbar-title { font-weight: bold; font-size: 16px; }
.toolbar-actions { display: flex; gap: 10px; align-items: center; }
.count { color: #909399; font-weight: normal; font-size: 13px; margin-left: 6px; }
</style>
