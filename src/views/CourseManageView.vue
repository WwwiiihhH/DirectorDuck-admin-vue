<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import request from '@/utils/request'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus, Refresh, UploadFilled, VideoPlay } from '@element-plus/icons-vue'

const loading = ref(false)
const submitting = ref(false)
const uploadingVideo = ref(false)
const tableData = ref([])
const dialogVisible = ref(false)
const previewDialogVisible = ref(false)
const previewTitle = ref('')
const previewVideoUrl = ref('')
const formRef = ref(null)
const uploadRef = ref(null)

const categoryOptions = [
  { label: '言语', value: 0 },
  { label: '数量', value: 1 },
  { label: '逻辑', value: 2 },
  { label: '资料', value: 3 },
  { label: '政治', value: 4 },
  { label: '常识', value: 5 },
  { label: '申论', value: 6 }
]

const form = reactive({
  title: '',
  teacher: '',
  description: '',
  category: null,
  videoUrl: ''
})

const rules = {
  title: [{ required: true, message: '请输入课程标题', trigger: 'blur' }],
  teacher: [{ required: true, message: '请输入授课老师', trigger: 'blur' }],
  category: [{ required: true, message: '请选择课程分类', trigger: 'change' }],
  videoUrl: [{ required: true, message: '请先上传 MP4 视频文件', trigger: 'change' }]
}

const uploadHeaders = computed(() => {
  const token = localStorage.getItem('admin-token')
  return token ? { Authorization: token } : {}
})
const uploadAction = '/api/file/upload/course-video'

const normalizeVideoUrl = (val) => {
  if (!val) return ''
  if (val.startsWith('http://') || val.startsWith('https://')) return val
  const clean = val.replace(/\\/g, '/')
  const file = clean.split('/').pop()
  if (clean.startsWith('/videos/')) return clean
  return file ? `/videos/${file}` : clean
}

const resolveVideoUrl = (val) => normalizeVideoUrl(val)

const fetchList = async () => {
  loading.value = true
  try {
    const res = await request.get('/admin/courses')
    tableData.value = Array.isArray(res) ? res : []
  } catch (e) {
    tableData.value = []
  } finally {
    loading.value = false
  }
}

const resetForm = () => {
  form.title = ''
  form.teacher = ''
  form.description = ''
  form.category = null
  form.videoUrl = ''
  formRef.value?.clearValidate()
  uploadRef.value?.clearFiles()
}

const openCreateDialog = () => {
  resetForm()
  dialogVisible.value = true
}

const beforeVideoUpload = (rawFile) => {
  const isMp4ByType = rawFile.type === 'video/mp4'
  const isMp4ByName = /\.mp4$/i.test(rawFile.name || '')
  if (!isMp4ByType && !isMp4ByName) {
    ElMessage.error('仅支持上传 MP4 视频')
    return false
  }
  uploadingVideo.value = true
  return true
}

const handleUploadSuccess = (response) => {
  uploadingVideo.value = false
  if (response?.code === 200 && response?.data) {
    form.videoUrl = normalizeVideoUrl(response.data)
    formRef.value?.validateField('videoUrl')
    ElMessage.success('视频上传成功')
    return
  }
  form.videoUrl = ''
  uploadRef.value?.clearFiles()
  ElMessage.error(response?.message || '视频上传失败')
}

const handleUploadError = () => {
  uploadingVideo.value = false
  form.videoUrl = ''
  uploadRef.value?.clearFiles()
  ElMessage.error('视频上传失败，请检查网络或后端服务')
}

const handleUploadRemove = () => {
  form.videoUrl = ''
  formRef.value?.validateField('videoUrl')
}

const handleUploadExceed = () => {
  ElMessage.warning('只能上传一个视频文件，请先移除当前文件')
}

const submitForm = async () => {
  if (!formRef.value || submitting.value) return
  try {
    await formRef.value.validate()
  } catch (e) {
    return
  }

  submitting.value = true
  try {
    const payload = {
      title: form.title,
      teacher: form.teacher,
      description: form.description,
      category: form.category,
      videoUrl: normalizeVideoUrl(form.videoUrl)
    }
    await request.post('/admin/courses', payload)
    ElMessage.success('课程已添加')
    dialogVisible.value = false
    resetForm()
    await fetchList()
  } finally {
    submitting.value = false
  }
}

const handleDelete = (row) => {
  ElMessageBox.confirm(`确定要删除课程《${row.title}》吗？`, '删除课程', { type: 'error' })
    .then(async () => {
      await request.delete(`/admin/courses/${row.id}`)
      ElMessage.success('课程已删除')
      await fetchList()
    })
    .catch(() => {})
}

const formatCategory = (val) => {
  const item = categoryOptions.find(c => c.value === val)
  return item ? item.label : val
}

const handlePreview = (row) => {
  const videoUrl = resolveVideoUrl(row.videoUrl)
  if (!videoUrl) {
    ElMessage.warning('该课程缺少视频地址')
    return
  }
  previewTitle.value = row.title || '课程视频'
  previewVideoUrl.value = videoUrl
  previewDialogVisible.value = true
}

const onPreviewClosed = () => {
  previewVideoUrl.value = ''
}

onMounted(fetchList)
</script>

<template>
  <div class="page-container">
    <el-card class="box-card toolbar">
      <div class="toolbar-row">
        <div class="toolbar-title">课程管理</div>
        <div class="toolbar-actions">
          <el-button type="primary" :icon="Plus" @click="openCreateDialog">新增课程</el-button>
          <el-button :icon="Refresh" @click="fetchList">刷新</el-button>
        </div>
      </div>
    </el-card>

    <el-card class="box-card" style="margin-top: 15px;">
      <el-table :data="tableData" border stripe v-loading="loading" height="calc(100vh - 220px)">
        <el-table-column prop="id" label="ID" width="70" align="center" />
        <el-table-column prop="title" label="标题" min-width="220" show-overflow-tooltip />
        <el-table-column prop="teacher" label="老师" width="120" />
        <el-table-column prop="category" label="分类" width="100" align="center">
          <template #default="scope">
            {{ formatCategory(scope.row.category) }}
          </template>
        </el-table-column>
        <el-table-column prop="description" label="简介" min-width="240" show-overflow-tooltip />
        <el-table-column label="视频地址" min-width="260" show-overflow-tooltip>
          <template #default="scope">
            <el-link :href="resolveVideoUrl(scope.row.videoUrl)" target="_blank">
              {{ resolveVideoUrl(scope.row.videoUrl) }}
            </el-link>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="190" align="center" fixed="right">
          <template #default="scope">
            <el-button size="small" type="primary" plain :icon="VideoPlay" @click="handlePreview(scope.row)">
              预览
            </el-button>
            <el-button type="danger" size="small" plain @click="handleDelete(scope.row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <el-dialog v-model="dialogVisible" title="新增课程" width="650px" @closed="resetForm">
      <el-form ref="formRef" :model="form" :rules="rules" label-width="90px">
        <el-form-item label="课程标题" prop="title">
          <el-input v-model="form.title" placeholder="请输入课程标题" />
        </el-form-item>
        <el-form-item label="授课老师" prop="teacher">
          <el-input v-model="form.teacher" placeholder="请输入老师姓名" />
        </el-form-item>
        <el-form-item label="课程分类" prop="category">
          <el-select v-model="form.category" placeholder="请选择分类" style="width: 100%">
            <el-option v-for="c in categoryOptions" :key="c.value" :label="c.label" :value="c.value" />
          </el-select>
        </el-form-item>

        <el-form-item label="视频文件" prop="videoUrl">
          <el-upload
            ref="uploadRef"
            class="course-video-uploader"
            drag
            :action="uploadAction"
            :headers="uploadHeaders"
            :show-file-list="true"
            :auto-upload="true"
            :limit="1"
            accept="video/mp4,.mp4"
            name="file"
            :before-upload="beforeVideoUpload"
            :on-success="handleUploadSuccess"
            :on-error="handleUploadError"
            :on-remove="handleUploadRemove"
            :on-exceed="handleUploadExceed"
          >
            <el-icon class="el-icon--upload"><UploadFilled /></el-icon>
            <div class="el-upload__text">拖拽 MP4 到此处，或 <em>点击上传</em></div>
            <template #tip>
              <div class="el-upload__tip">
                仅支持 MP4。上传后会自动生成视频地址并写入课程记录。
              </div>
            </template>
          </el-upload>

          <el-input
            v-model="form.videoUrl"
            readonly
            style="margin-top: 8px;"
            placeholder="上传成功后会自动生成 /videos/xxx.mp4"
          />
        </el-form-item>

        <el-form-item label="课程简介" prop="description">
          <el-input v-model="form.description" type="textarea" :rows="3" placeholder="课程简介（可选）" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" :loading="submitting || uploadingVideo" @click="submitForm">
          保存
        </el-button>
      </template>
    </el-dialog>

    <el-dialog
      v-model="previewDialogVisible"
      :title="`课程预览：${previewTitle}`"
      width="900px"
      @closed="onPreviewClosed"
    >
      <video v-if="previewVideoUrl" class="preview-video" :src="previewVideoUrl" controls preload="metadata" />
      <div v-else class="preview-empty">暂无可预览视频</div>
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

.course-video-uploader {
  width: 100%;
}

.preview-video {
  width: 100%;
  max-height: 68vh;
  background: #000;
  border-radius: var(--ios-radius-md);
}

.preview-empty {
  color: #94a3b8;
  text-align: center;
  padding: 40px 0;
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
