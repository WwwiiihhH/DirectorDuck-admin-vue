<script setup>
import { useRouter, useRoute } from 'vue-router'
import { computed } from 'vue'

const router = useRouter()
const route = useRoute()

const isLoginPage = computed(() => route.path === '/login')

const handleLogout = () => {
  localStorage.removeItem('admin-token')
  localStorage.removeItem('admin-username')
  router.push('/login')
}
</script>

<template>
  <div v-if="isLoginPage" style="height: 100vh;">
    <RouterView />
  </div>

  <div v-else class="common-layout">
    <!-- Fluid background blobs for Liquid Glass Refraction -->
    <div class="blob-bg blob-1"></div>
    <div class="blob-bg blob-2"></div>
    <div class="blob-bg blob-3"></div>

    <el-container class="app-container">
      <el-aside width="auto" class="floating-sidebar">
        <el-menu
          class="el-menu-vertical-demo"
          :default-active="$route.path"
          router
        >
          <div class="logo">鸭局长后台</div>
          <el-menu-item index="/dashboard">
            <el-icon><Odometer /></el-icon><span>首页</span>
          </el-menu-item>
          <el-menu-item index="/exam">
            <el-icon><Timer /></el-icon><span>模考管理</span>
          </el-menu-item>
          <el-menu-item index="/exam-results">
            <el-icon><Trophy /></el-icon><span>模考成绩</span>
          </el-menu-item>
          <el-menu-item index="/course">
            <el-icon><VideoCamera /></el-icon><span>课程管理</span>
          </el-menu-item>
          <el-menu-item index="/question">
            <el-icon><Document /></el-icon><span>题库管理</span>
          </el-menu-item>
          <el-menu-item index="/user">
            <el-icon><User /></el-icon><span>用户管理</span>
          </el-menu-item>
          <el-menu-item index="/user-learning">
            <el-icon><DataAnalysis /></el-icon><span>用户学习数据</span>
          </el-menu-item>
          <el-menu-item index="/posts">
            <el-icon><ChatLineSquare /></el-icon><span>社区帖子</span>
          </el-menu-item>
          <el-menu-item index="/notice">
            <el-icon><Bell /></el-icon><span>公告管理</span>
          </el-menu-item>
        </el-menu>
      </el-aside>

      <el-container>
        <el-header class="header">
          <div class="header-content">
            <span>管理员控制台</span>
            <el-button type="danger" size="small" plain @click="handleLogout" style="margin-left: 15px;">
              退出登录
            </el-button>
          </div>
        </el-header>
        <el-main>
          <RouterView />
        </el-main>
      </el-container>
    </el-container>
  </div>
</template>

<style scoped>
.common-layout,
.el-container {
  height: 100vh;
  background-color: transparent;
  position: relative;
  overflow: hidden;
}

.app-container {
  position: relative;
  z-index: 10;
}

/* Base styling for background blobs */
.blob-bg {
  position: absolute;
  border-radius: 50%;
  filter: blur(80px);
  opacity: 0.6;
  z-index: 0;
  animation: floatBlobs 20s infinite ease-in-out alternate;
}

.blob-1 {
  width: 500px;
  height: 500px;
  background: #a78bfa; /* Soft purple */
  top: -100px;
  left: -100px;
}

.blob-2 {
  width: 600px;
  height: 600px;
  background: #60a5fa; /* Soft blue */
  bottom: -200px;
  right: -100px;
  animation-delay: -5s;
}

.blob-3 {
  width: 400px;
  height: 400px;
  background: #34d399; /* Soft green */
  top: 40%;
  left: 30%;
  animation-delay: -10s;
}

@keyframes floatBlobs {
  0% { transform: translate(0, 0) scale(1); }
  50% { transform: translate(100px, 50px) scale(1.1); }
  100% { transform: translate(-50px, 100px) scale(0.9); }
}

.floating-sidebar {
  margin: 16px 0 16px 16px;
  border-radius: var(--ios-radius-xl);
  background: var(--ios-glass-bg);
  backdrop-filter: var(--ios-glass-filter);
  -webkit-backdrop-filter: var(--ios-glass-filter);
  border: var(--ios-glass-border);
  box-shadow: var(--ios-shadow-md);
  overflow: hidden;
  height: calc(100vh - 32px);
  transition: var(--ios-transition);
}

.el-menu-vertical-demo {
  border-right: none;
  background: transparent;
}

.el-menu-vertical-demo:not(.el-menu--collapse) {
  width: 200px;
}

.logo {
  height: 60px;
  line-height: 60px;
  text-align: center;
  color: var(--color-text);
  font-weight: 700;
  font-size: 20px;
  letter-spacing: 1px;
}

/* 覆盖菜单样式以适应浅色玻璃风格 */
:deep(.el-menu-item) {
  color: var(--vt-c-text-light-2) !important;
  margin: 4px 12px;
  border-radius: var(--ios-radius-md);
  transition: var(--ios-transition);
}

:deep(.el-menu-item.is-active) {
  background-color: var(--ios-primary);
  color: white !important;
  box-shadow: 0 4px 12px rgba(0, 122, 255, 0.3);
}

:deep(.el-menu-item:hover:not(.is-active)) {
  background-color: rgba(0, 0, 0, 0.05);
  transform: translateX(4px);
}

.header {
  height: 64px;
  margin: 16px 24px 0 24px;
  border-radius: var(--ios-radius-pill);
  background: var(--ios-glass-bg);
  backdrop-filter: var(--ios-glass-filter);
  -webkit-backdrop-filter: var(--ios-glass-filter);
  border: var(--ios-glass-border);
  box-shadow: var(--ios-shadow-sm);
  display: flex;
  align-items: center;
  justify-content: flex-end;
  padding: 0 24px;
}

.header-content {
  display: flex;
  align-items: center;
  gap: 16px;
  font-weight: 500;
}

:deep(.el-main) {
  padding: 16px;
  height: calc(100vh - 96px); /* 100vh - header(64) - header-margin-top(16) - main-padding(16) */
  overflow-y: auto;
}

/* 自定义滚动条 */
::-webkit-scrollbar {
  width: 8px;
  height: 8px;
}

::-webkit-scrollbar-track {
  background: transparent;
}

::-webkit-scrollbar-thumb {
  background: rgba(0, 0, 0, 0.1);
  border-radius: 4px;
}

::-webkit-scrollbar-thumb:hover {
  background: rgba(0, 0, 0, 0.2);
}
</style>
