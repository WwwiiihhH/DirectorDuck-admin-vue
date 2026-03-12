<script setup>
import { ref, reactive } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import axios from 'axios'
import { User, Lock } from '@element-plus/icons-vue'

const router = useRouter()
const loading = ref(false)

const form = reactive({
  username: '',
  password: ''
})

const rules = {
  username: [{ required: true, message: '请输入用户名', trigger: 'blur' }],
  password: [{ required: true, message: '请输入密码', trigger: 'blur' }]
}

const formRef = ref(null)

const handleLogin = async () => {
  if (!formRef.value) return

  await formRef.value.validate(async (valid) => {
    if (!valid) return
    loading.value = true

    try {
      const response = await axios.post('/api/admin/login', {
        username: form.username,
        password: form.password
      })

      const res = response?.data
      if (!res || res.code !== 200) {
        ElMessage.error(res?.message || '登录失败')
        return
      }

      const token = res.data
      if (!token) {
        ElMessage.error('无法获取 Token')
        return
      }

      localStorage.setItem('admin-token', token)
      localStorage.setItem('admin-username', form.username)

      ElMessage.success('登录成功')
      router.push('/dashboard')
    } catch (error) {
      const status = error?.response?.status
      if (status === 401) {
        ElMessage.error('账号或密码错误')
      } else if (status === 403) {
        ElMessage.error('无权限访问（需要管理员权限）')
      } else if (!error?.response) {
        ElMessage.error('无法连接到后端系统')
      } else {
        ElMessage.error(`登录失败（HTTP ${status}）`)
      }
    } finally {
      loading.value = false
    }
  })
}
</script>

<template>
  <div class="login-container">
    <!-- Fluid background blobs for Liquid Glass Refraction specifically for Login -->
    <div class="blob-bg blob-login-1"></div>
    <div class="blob-bg blob-login-2"></div>

    <div class="login-box">
      <div class="title">鸭局长后台管理系统</div>
      <div class="subtitle">欢迎回来，请登录</div>

      <el-form :model="form" :rules="rules" ref="formRef" size="large">
        <el-form-item prop="username">
          <el-input
            v-model="form.username"
            placeholder="管理员账号 (admin)"
            :prefix-icon="User"
            @keyup.enter="handleLogin"
            class="ios-input"
          />
        </el-form-item>

        <el-form-item prop="password">
          <el-input
            v-model="form.password"
            type="password"
            placeholder="密码 (123456)"
            :prefix-icon="Lock"
            show-password
            @keyup.enter="handleLogin"
            class="ios-input"
          />
        </el-form-item>

        <el-form-item>
          <el-button type="primary" class="login-btn" :loading="loading" @click="handleLogin">
            立即登录
          </el-button>
        </el-form-item>
      </el-form>
    </div>
  </div>
</template>

<style scoped>
.login-container {
  height: 100vh;
  display: flex;
  justify-content: center;
  align-items: center;
  background-color: transparent; /* Use global body gradient */
  position: relative;
  overflow: hidden;
}

/* Background Blobs specific to Login */
.blob-bg {
  position: absolute;
  border-radius: 50%;
  filter: blur(80px);
  opacity: 0.7;
  z-index: 0;
  animation: loginFloat 15s infinite ease-in-out alternate;
}

.blob-login-1 {
  width: 600px;
  height: 600px;
  background: #a78bfa;
  top: -100px;
  right: -100px;
}

.blob-login-2 {
  width: 500px;
  height: 500px;
  background: #60a5fa;
  bottom: -100px;
  left: -100px;
  animation-delay: -7s;
}

@keyframes loginFloat {
  0% { transform: translate(0, 0) scale(1); }
  50% { transform: translate(-100px, 50px) scale(1.1); }
  100% { transform: translate(50px, -100px) scale(0.9); }
}

@keyframes floatInTop {
  from {
    opacity: 0;
    transform: translateY(40px) scale(0.95);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

.login-box {
  width: 420px;
  padding: 48px;
  
  /* iOS 26 Liquid Glass Override */
  background: var(--ios-glass-bg);
  backdrop-filter: var(--ios-glass-filter);
  -webkit-backdrop-filter: var(--ios-glass-filter);
  border-radius: var(--ios-radius-xl);
  border: var(--ios-glass-border);
  box-shadow: var(--ios-shadow-lg);
  
  position: relative;
  z-index: 10;
  animation: floatInTop 1s cubic-bezier(0.2, 0.8, 0.2, 1) both;
}

.title {
  text-align: center;
  font-size: 28px;
  font-weight: 700;
  color: var(--color-heading);
  margin-bottom: 8px;
  letter-spacing: -0.5px;
}

.subtitle {
  text-align: center;
  font-size: 14px;
  color: var(--color-text);
  margin-bottom: 32px;
  opacity: 0.8;
}

.login-btn { 
  width: 100%; 
  margin-top: 16px;
  height: 48px;
  font-size: 16px;
  font-weight: 600;
  box-shadow: 0 8px 16px rgba(0, 122, 255, 0.2);
}

/* Force larger pill radius for login inputs */
:deep(.el-input__wrapper) {
  padding: 4px 16px;
}
</style>
