// src/utils/request.js
import axios from 'axios'
import { ElMessage } from 'element-plus'
import router from '@/router'

const service = axios.create({
  baseURL: '/api',
  timeout: 5000
})

// 请求拦截：自动带上 Sa-Token
service.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('admin-token')
    if (token) {
      config.headers['Authorization'] = token
    }
    return config
  },
  (error) => Promise.reject(error)
)

// 响应拦截：兼容多种返回结构
service.interceptors.response.use(
  (response) => {
    const res = response.data

    // ✅ 1) 如果后端是 Result 包装：{ code, data, message }
    if (res && Object.prototype.hasOwnProperty.call(res, 'code')) {
      if (res.code !== 200) {
        ElMessage.error(res.message || '请求失败')
        return Promise.reject(new Error(res.message || 'Error'))
      }
      return res.data
    }

    // ✅ 2) 如果后端直接返回数组/对象：直接返回它本身
    return res
  },
  (error) => {
    const status = error?.response?.status

    // 401：未登录/Token 失效
    if (status === 401) {
      ElMessage.error('登录已过期或账号密码错误，请重新登录')
      localStorage.removeItem('admin-token')
      localStorage.removeItem('admin-username')
      router.push('/login')
    }
    // 403：已认证但无权限
    else if (status === 403) {
      ElMessage.error('无权限访问（需要管理员权限）')
      // 这里也可以选择踢回登录页，避免页面“空白”
      router.push('/login')
    } else {
      ElMessage.error(error?.message || '请求失败')
    }

    return Promise.reject(error)
  }
)

export default service
