<script setup>
import { ref, reactive, onMounted, watch, computed } from 'vue'
import request from '@/utils/request'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Plus, Search, Picture, Delete, View } from '@element-plus/icons-vue' // 引入图标

// --- 状态定义 ---
const loading = ref(false)
const categories = ref([])       
const subCategories = ref([])    
const tableData = ref([])        

// 上传配置
const uploadHeaders = computed(() => {
  const token = localStorage.getItem('admin-token')
  return token ? { Authorization: token } : {}
})
const uploadAction = '/api/file/upload/quiz-image'

// 筛选表单
const queryForm = reactive({
  categoryId: '',
  subcategoryId: ''
})

// --- 1. 初始化与联动逻辑 ---
const loadCategories = async () => {
  try {
    const res = await request.get('/questions/categories')
    categories.value = res
    return res // 返回数据供 handleQuery 使用
  } catch (e) { 
    console.error(e) 
    return []
  }
}

watch(() => queryForm.categoryId, async (newVal) => {
  queryForm.subcategoryId = '' 
  subCategories.value = []     
  if (newVal) {
    try {
      const res = await request.get(`/questions/subcategories/${newVal}`)
      subCategories.value = res
    } catch (e) { console.error(e) }
  }
})

// --- 2. 核心查询逻辑 (已升级支持“查询全部”) ---
const handleQuery = async () => {
  loading.value = true
  tableData.value = [] // 清空旧数据

  try {
    // 场景 A: 如果选了子类 -> 查子类
    if (queryForm.subcategoryId) {
      const res = await request.get(`/questions/by-subcategory/${queryForm.subcategoryId}`)
      tableData.value = res
    }
    // 场景 B: 如果只选了大类 -> 查大类
    else if (queryForm.categoryId) {
      const res = await request.get(`/questions/by-category/${queryForm.categoryId}`)
      tableData.value = res
    }
    // 场景 C: 什么都没选 -> 查全部 (前端聚合)
    else {
      // 1. 确保拿到所有分类列表
      let allCats = categories.value
      if (allCats.length === 0) {
        allCats = await loadCategories()
      }

      // 2. 并行发送请求，获取每个大类下的题目
      // Promise.all 可以同时发多个请求，速度快
      const requests = allCats.map(cat => request.get(`/questions/by-category/${cat.id}`))
      const results = await Promise.all(requests)
      
      // 3. 把所有结果数组拼成一个大数组 (flat)
      // 结果可能是 [ [题1, 题2], [题3], [] ] -> [题1, 题2, 题3]
      tableData.value = results.flat()
      
      // 提示一下用户（可选）
      if(tableData.value.length === 0) {
        ElMessage.info('数据库当前没有题目')
      }
    }
  } catch (e) {
    ElMessage.error('查询失败，请检查后端服务')
  } finally {
    loading.value = false
  }
}

// --- 3. 详情逻辑 ---
const detailVisible = ref(false)
const currentDetail = ref({})
const handleViewDetail = async (row) => {
  try {
    const res = await request.get(`/questions/detail/uuid/${row.uuid}`)
    currentDetail.value = res
    detailVisible.value = true
  } catch (e) { ElMessage.error('获取详情失败') }
}

// --- 4. 删除逻辑 ---
const handleDelete = (row) => {
  ElMessageBox.confirm(`确定要删除题目吗？`, '警告', { type: 'error' })
    .then(async () => {
      await request.delete('/questions/delete', { data: { uuid: row.uuid } })
      ElMessage.success('删除成功')
      handleQuery() // 刷新当前列表
    })
}

// --- 5. 新增题目逻辑 ---
const addVisible = ref(false)
const addFormRef = ref(null)

const addForm = reactive({
  categoryId: '',
  subcategoryId: '',
  questionText: '',
  questionImage: '', 
  optionA: '',
  optionB: '',
  optionC: '',
  optionD: '',
  correctAnswer: 'A',
  analysis: '',
  difficultyLevel: 1 
})

const addSubCategories = ref([])
const handleAddCategoryChange = async (val) => {
  addForm.subcategoryId = ''
  if (val) {
    const res = await request.get(`/questions/subcategories/${val}`)
    addSubCategories.value = res
  }
}

// src/views/QuestionView.vue

const handleUploadSuccess = (response, uploadFile) => {
  if (response.code === 200) {
    // 只写入文件名，访问时再拼接
    addForm.questionImage = response.data
    
    ElMessage.success('图片上传成功')
  } else {
    ElMessage.error(response.message || '上传失败')
  }
}

const handleUploadError = (error) => {
  ElMessage.error('上传出错，请检查网络')
}

// 提交新增
const submitAdd = async () => {
  if (!addFormRef.value) return
  await addFormRef.value.validate(async (valid) => {
    if (valid) {
      try {
        await request.post('/questions/add', addForm)
        ElMessage.success('题目录入成功')
        addVisible.value = false
        addFormRef.value.resetFields()
        addForm.questionImage = '' 
        handleQuery() // 录入完成后自动刷新列表
      } catch (e) { }
    }
  })
}

// 验证规则
const rules = {
  categoryId: [{ required: true, message: '请选择大类', trigger: 'change' }],
  subcategoryId: [{ required: true, message: '请选择子类', trigger: 'change' }],
  questionText: [{ required: true, message: '请输入题干', trigger: 'blur' }],
  optionA: [{ required: true, message: '请输入选项A', trigger: 'blur' }],
  optionB: [{ required: true, message: '请输入选项B', trigger: 'blur' }],
  optionC: [{ required: true, message: '请输入选项C', trigger: 'blur' }],
  optionD: [{ required: true, message: '请输入选项D', trigger: 'blur' }],
  correctAnswer: [{ required: true, message: '请选择正确答案', trigger: 'change' }]
}

const formatDifficulty = (level) => {
  const map = { 1: '简单', 2: '中等', 3: '困难' }
  return map[level] || level
}

// Normalize question image path for display/preview
const normalizeQuestionImage = (url) => {
  if (!url) return ''
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:')) return url
  if (url.startsWith('/quizuploads/') || url.startsWith('/uploads/') || url.startsWith('/images/')) return url
  const clean = url.replace(/\\/g, '/')
  const file = clean.split('/').pop()
  return file ? `/quizuploads/${file}` : url
}

// 页面加载时：先加载分类，然后立即查全部题目
onMounted(async () => {
  await loadCategories()
  handleQuery() // <--- 这里加上，一进页面就查全部
})
</script>

<template>
  <div class="page-container">
    <el-card class="box-card toolbar">
      <el-form :inline="true" :model="queryForm">
        <el-form-item label="分类筛选">
          <el-select v-model="queryForm.categoryId" placeholder="全部大类" style="width: 160px" clearable>
            <el-option v-for="c in categories" :key="c.id" :label="c.categoryName" :value="c.id" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-select v-model="queryForm.subcategoryId" placeholder="全部子类" style="width: 160px" :disabled="!queryForm.categoryId" clearable>
            <el-option v-for="s in subCategories" :key="s.id" :label="s.subcategoryName" :value="s.id" />
          </el-select>
        </el-form-item>
        <el-form-item>
          <el-button type="primary" @click="handleQuery" :loading="loading"><el-icon><Search /></el-icon> 查询</el-button>
          <el-button type="success" @click="addVisible = true"><el-icon><Plus /></el-icon> 录入新题</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <el-card class="box-card" style="margin-top: 15px;">
      <el-table :data="tableData" border stripe v-loading="loading" height="calc(100vh - 220px)">
        <el-table-column prop="id" label="ID" width="70" align="center" />
        <el-table-column prop="questionText" label="题干内容" show-overflow-tooltip min-width="300" />
        <el-table-column label="图片" width="70" align="center">
          <template #default="scope">
             <el-image
               v-if="normalizeQuestionImage(scope.row.questionImage)"
               :src="normalizeQuestionImage(scope.row.questionImage)"
               :preview-src-list="[normalizeQuestionImage(scope.row.questionImage)]"
               preview-teleported
               fit="cover"
               style="width: 34px; height: 34px; border-radius: 4px;"
             />
             <span v-else style="color: #ccc;">-</span>
          </template>
        </el-table-column>
        <el-table-column prop="difficultyLevel" label="难度" width="80" align="center">
          <template #default="scope">
            <el-tag :type="scope.row.difficultyLevel === 3 ? 'danger' : (scope.row.difficultyLevel === 2 ? 'warning' : 'success')">
              {{ formatDifficulty(scope.row.difficultyLevel) }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="180" align="center" fixed="right">
          <template #default="scope">
            <el-button size="small" type="primary" plain @click="handleViewDetail(scope.row)"><el-icon><View /></el-icon> 详情</el-button>
            <el-button size="small" type="danger" plain @click="handleDelete(scope.row)"><el-icon><Delete /></el-icon> 删除</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <el-dialog v-model="detailVisible" title="题目详情" width="600px">
      <el-descriptions border :column="1" direction="vertical">
        <el-descriptions-item label="UUID">{{ currentDetail.uuid }}</el-descriptions-item>
        <el-descriptions-item label="题干">
          {{ currentDetail.questionText }}
          <div v-if="currentDetail.questionImage" style="margin-top: 10px;">
            <img :src="normalizeQuestionImage(currentDetail.questionImage)" style="max-width: 100%; max-height: 200px; border: 1px solid #eee;" />
          </div>
        </el-descriptions-item>
        <el-descriptions-item label="选项">
          <div class="option-item">A: {{ currentDetail.optionA }}</div>
          <div class="option-item">B: {{ currentDetail.optionB }}</div>
          <div class="option-item">C: {{ currentDetail.optionC }}</div>
          <div class="option-item">D: {{ currentDetail.optionD }}</div>
        </el-descriptions-item>
        <el-descriptions-item label="正确答案"><strong style="color: #67C23A;">{{ currentDetail.correctAnswer }}</strong></el-descriptions-item>
        <el-descriptions-item label="解析">{{ currentDetail.analysis || '暂无解析' }}</el-descriptions-item>
      </el-descriptions>
      <template #footer><el-button @click="detailVisible = false">关闭</el-button></template>
    </el-dialog>

    <el-dialog v-model="addVisible" title="录入新题目" width="700px" top="5vh">
      <el-form :model="addForm" :rules="rules" ref="addFormRef" label-width="100px">
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="所属大类" prop="categoryId">
              <el-select v-model="addForm.categoryId" placeholder="请选择" style="width: 100%" @change="handleAddCategoryChange">
                <el-option v-for="c in categories" :key="c.id" :label="c.categoryName" :value="c.id" />
              </el-select>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="所属子类" prop="subcategoryId">
              <el-select v-model="addForm.subcategoryId" placeholder="请先选大类" style="width: 100%" :disabled="!addForm.categoryId">
                <el-option v-for="s in addSubCategories" :key="s.id" :label="s.subcategoryName" :value="s.id" />
              </el-select>
            </el-form-item>
          </el-col>
        </el-row>

        <el-form-item label="题目题干" prop="questionText">
          <el-input v-model="addForm.questionText" type="textarea" :rows="3" placeholder="请输入题目内容" />
        </el-form-item>

        <el-form-item label="题目图片" prop="questionImage">
          <el-upload
            class="avatar-uploader"
            :action="uploadAction"
            :headers="uploadHeaders"
            :show-file-list="false"
            :on-success="handleUploadSuccess"
            :on-error="handleUploadError"
            name="file"
            accept="image/*"
          >
            <img v-if="addForm.questionImage" :src="normalizeQuestionImage(addForm.questionImage)" class="avatar" />
            <el-icon v-else class="avatar-uploader-icon"><Plus /></el-icon>
          </el-upload>
          <div style="font-size: 12px; color: #999; line-height: 1.2; margin-top: 5px;">
            点击图标选择图片上传，支持 jpg/png
          </div>
        </el-form-item>

        <el-divider content-position="left">选项设置</el-divider>
        <el-row :gutter="20">
          <el-col :span="12"><el-form-item label="选项 A" prop="optionA"><el-input v-model="addForm.optionA" /></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="选项 B" prop="optionB"><el-input v-model="addForm.optionB" /></el-form-item></el-col>
        </el-row>
        <el-row :gutter="20">
          <el-col :span="12"><el-form-item label="选项 C" prop="optionC"><el-input v-model="addForm.optionC" /></el-form-item></el-col>
          <el-col :span="12"><el-form-item label="选项 D" prop="optionD"><el-input v-model="addForm.optionD" /></el-form-item></el-col>
        </el-row>

        <el-divider content-position="left">答案与解析</el-divider>
        <el-row :gutter="20">
          <el-col :span="12">
            <el-form-item label="正确答案" prop="correctAnswer">
              <el-radio-group v-model="addForm.correctAnswer">
                <el-radio-button label="A" /><el-radio-button label="B" /><el-radio-button label="C" /><el-radio-button label="D" />
              </el-radio-group>
            </el-form-item>
          </el-col>
          <el-col :span="12">
            <el-form-item label="难度等级" prop="difficultyLevel">
               <el-rate v-model="addForm.difficultyLevel" :max="3" :texts="['简单', '简单', '中等', '困难']" show-text />
            </el-form-item>
          </el-col>
        </el-row>
        <el-form-item label="题目解析" prop="analysis">
          <el-input v-model="addForm.analysis" type="textarea" :rows="3" />
        </el-form-item>
      </el-form>
      <template #footer>
        <span class="dialog-footer">
          <el-button @click="addVisible = false">取消</el-button>
          <el-button type="primary" @click="submitAdd">确认录入</el-button>
        </span>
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
}

.box-card:hover {
  box-shadow: var(--ios-shadow-lg);
}

.toolbar {
  padding: 16px 20px;
}

.option-item { padding: 8px 0; border-bottom: 1px dashed rgba(0,0,0,0.1); }

/* 上传组件样式 */
.avatar-uploader .el-upload {
  border: 1px dashed var(--el-border-color);
  border-radius: 6px;
  cursor: pointer;
  position: relative;
  overflow: hidden;
  transition: var(--el-transition-duration-fast);
}
.avatar-uploader .el-upload:hover {
  border-color: var(--el-color-primary);
}
.avatar-uploader-icon {
  font-size: 28px;
  color: #8c939d;
  width: 100px;
  height: 100px;
  text-align: center;
  line-height: 100px;
  display: flex;
  justify-content: center;
  align-items: center;
}
.avatar {
  width: 100px;
  height: 100px;
  display: block;
  object-fit: cover;
}
</style>

<style scoped>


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
:deep(.el-descriptions__cell) {
  background: transparent !important;
}
</style>
