<script setup>
import { ref, computed, onMounted } from 'vue'
import request from '@/utils/request'
import { ElMessage, ElMessageBox } from 'element-plus'
import { Search, Refresh, View, ChatLineSquare } from '@element-plus/icons-vue'

const tableData = ref([])
const loading = ref(false)
const searchKeyword = ref('')
const onlyHasImage = ref(false)

const detailVisible = ref(false)
const currentPost = ref(null)

const commentDrawerVisible = ref(false)
const commentsLoading = ref(false)
const comments = ref([])
const commentPost = ref(null)

const fetchPosts = async () => {
  loading.value = true
  try {
    const res = await request.get('/posts/list-with-likes')
    tableData.value = Array.isArray(res) ? res : []
    if (tableData.value.length === 0) {
      ElMessage.info('当前没有帖子数据')
    }
  } catch (e) {
    tableData.value = []
  } finally {
    loading.value = false
  }
}

const filteredData = computed(() => {
  let list = tableData.value
  if (onlyHasImage.value) {
    list = list.filter(item => !!normalizePostImage(item.imageUrl))
  }
  return list
})

const formatDate = (dateStr) => {
  if (!dateStr) return '-'
  const d = new Date(dateStr)
  return d.toLocaleString()
}

const ASSET_BASE = (import.meta.env.VITE_ASSET_BASE_URL || (import.meta.env.DEV ? 'http://localhost:8080' : ''))
  .replace(/\/$/, '')

const withBase = (path) => (ASSET_BASE ? `${ASSET_BASE}${path}` : path)

const normalizePostImage = (url) => {
  if (!url) return ''
  if (url === 'null' || url === 'undefined') return ''
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:')) return url
  if (url.startsWith('/uploads/') || url.startsWith('/images/') || url.startsWith('/quizuploads/')) return withBase(url)
  const clean = url.replace(/\\/g, '/')
  const file = clean.split('/').pop()
  return file ? withBase(`/uploads/${file}`) : url
}

const openDetail = (row) => {
  currentPost.value = row
  detailVisible.value = true
}

const openComments = async (row) => {
  commentPost.value = row
  commentDrawerVisible.value = true
  commentsLoading.value = true
  try {
    const res = await request.get(`/comments/post/${row.id}`)
    comments.value = Array.isArray(res) ? res : []
  } catch (e) {
    comments.value = []
    ElMessage.error('获取评论失败')
  } finally {
    commentsLoading.value = false
  }
}

const handleDelete = (row) => {
  ElMessageBox.confirm(
    `确定要删除这条帖子吗？该操作不可恢复。`,
    '删除帖子',
    { type: 'error' }
  ).then(async () => {
    try {
      await request.delete(`/admin/posts/${row.id}`)
      ElMessage.success('帖子已删除')
      fetchPosts()
    } catch (e) {}
  })
}

onMounted(fetchPosts)
</script>

<template>
  <div class="page-container">
    <el-card class="box-card toolbar">
      <div class="toolbar-row">
        <div class="toolbar-title">
          <el-icon style="vertical-align: middle; margin-right: 6px;"><ChatLineSquare /></el-icon>
          社区帖子
        </div>
        <div class="toolbar-actions">
          <el-input
            v-model="searchKeyword"
            placeholder="搜索内容或发布者"
            style="width: 260px"
            clearable
          >
            <template #prefix>
              <el-icon><Search /></el-icon>
            </template>
          </el-input>
          <el-switch v-model="onlyHasImage" active-text="只看有图" />
          <el-button type="primary" :icon="Refresh" @click="fetchPosts">刷新</el-button>
        </div>
      </div>
    </el-card>

    <el-card class="box-card" style="margin-top: 15px;">
      <el-table :data="filteredData" border stripe v-loading="loading" height="calc(100vh - 220px)">
        <el-table-column prop="id" label="ID" width="70" align="center" />
        <el-table-column prop="content" label="内容" min-width="260" show-overflow-tooltip />
        <el-table-column label="图片" width="90" align="center">
          <template #default="scope">
            <el-image
              v-if="normalizePostImage(scope.row.imageUrl)"
              :src="normalizePostImage(scope.row.imageUrl)"
              :preview-src-list="[normalizePostImage(scope.row.imageUrl)]"
              preview-teleported
              fit="cover"
              style="width: 50px; height: 50px; border-radius: 6px;"
            />
            <span v-else style="color: #c0c4cc;">-</span>
          </template>
        </el-table-column>
        <el-table-column label="发布者" width="160">
          <template #default="scope">
            <div class="publisher">
              <div class="publisher-name">{{ scope.row.publisherUsername || '-' }}</div>
              <div class="publisher-id">ID: {{ scope.row.publisherId ?? '-' }}</div>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="createdAt" label="发布时间" width="180">
          <template #default="scope">
            {{ formatDate(scope.row.createdAt) }}
          </template>
        </el-table-column>
        <el-table-column label="互动" width="160" align="center">
          <template #default="scope">
            <el-tag type="success" style="margin-right: 6px;">赞 {{ scope.row.likeCount ?? 0 }}</el-tag>
            <el-tag type="info">评 {{ scope.row.commentCount ?? 0 }}</el-tag>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="180" align="center" fixed="right">
          <template #default="scope">
            <el-button size="small" type="primary" plain :icon="View" @click="openDetail(scope.row)">详情</el-button>
            <el-button size="small" type="success" plain @click="openComments(scope.row)">评论</el-button>
            <el-button size="small" type="danger" plain @click="handleDelete(scope.row)">删除</el-button>
          </template>
        </el-table-column>
      </el-table>
    </el-card>

    <el-dialog v-model="detailVisible" title="帖子详情" width="620px">
      <el-descriptions v-if="currentPost" border :column="1" direction="vertical">
        <el-descriptions-item label="帖子ID">{{ currentPost.id }}</el-descriptions-item>
        <el-descriptions-item label="发布者">
          {{ currentPost.publisherUsername || '-' }}（ID: {{ currentPost.publisherId ?? '-' }}）
        </el-descriptions-item>
        <el-descriptions-item label="发布时间">{{ formatDate(currentPost.createdAt) }}</el-descriptions-item>
        <el-descriptions-item label="内容">
          <div style="white-space: pre-wrap;">{{ currentPost.content }}</div>
          <div v-if="normalizePostImage(currentPost.imageUrl)" style="margin-top: 10px;">
            <el-image
              :src="normalizePostImage(currentPost.imageUrl)"
              :preview-src-list="[normalizePostImage(currentPost.imageUrl)]"
              preview-teleported
              fit="cover"
              style="max-width: 100%; border-radius: 8px;"
            />
          </div>
        </el-descriptions-item>
        <el-descriptions-item label="互动统计">
          点赞 {{ currentPost.likeCount ?? 0 }}，评论 {{ currentPost.commentCount ?? 0 }}
        </el-descriptions-item>
      </el-descriptions>
      <template #footer>
        <el-button @click="detailVisible = false">关闭</el-button>
      </template>
    </el-dialog>

    <el-drawer v-model="commentDrawerVisible" title="评论列表" size="40%">
      <div v-if="commentPost" class="comment-header">
        <div class="comment-title">
          帖子：{{ commentPost.content?.slice(0, 30) || '无内容' }}
        </div>
        <div class="comment-sub">
          {{ commentPost.publisherUsername || '-' }} · {{ formatDate(commentPost.createdAt) }}
        </div>
      </div>

      <el-skeleton v-if="commentsLoading" animated :rows="6" />

      <el-empty v-else-if="comments.length === 0" description="暂无评论" />

      <el-timeline v-else>
        <el-timeline-item
          v-for="item in comments"
          :key="item.id"
          :timestamp="formatDate(item.createdAt)"
          placement="top"
        >
          <div class="comment-item">
            <div class="comment-user">{{ item.username || '匿名用户' }}（ID: {{ item.userId ?? '-' }}）</div>
            <div class="comment-content">{{ item.content }}</div>
          </div>
        </el-timeline-item>
      </el-timeline>
    </el-drawer>
  </div>
</template>

<style scoped>
.page-container { padding: 10px; }
.box-card { border-radius: 8px; }
.toolbar-row { display: flex; align-items: center; justify-content: space-between; }
.toolbar-title { font-weight: bold; font-size: 16px; }
.toolbar-actions { display: flex; gap: 10px; align-items: center; }
.publisher { line-height: 1.2; }
.publisher-name { font-weight: 600; }
.publisher-id { color: #909399; font-size: 12px; margin-top: 4px; }
.comment-header { margin-bottom: 12px; }
.comment-title { font-weight: 600; margin-bottom: 4px; }
.comment-sub { color: #909399; font-size: 12px; }
.comment-item { padding: 4px 0; }
.comment-user { font-weight: 600; margin-bottom: 4px; }
.comment-content { color: #303133; white-space: pre-wrap; }
</style>
