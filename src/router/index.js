import { createRouter, createWebHistory } from 'vue-router'
import LoginView from '../views/LoginView.vue'
import DashboardView from '../views/DashboardView.vue'
import ExamView from '../views/ExamView.vue'
import ExamResultView from '../views/ExamResultView.vue'
import CourseManageView from '../views/CourseManageView.vue'
import QuestionView from '../views/QuestionView.vue'
import UserView from '../views/UserView.vue'
import UserLearningStatsView from '../views/UserLearningStatsView.vue'
import PostView from '../views/PostView.vue'
import NoticeView from '../views/NoticeView.vue'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    { path: '/', redirect: '/dashboard' },
    {
      path: '/login',
      name: 'login',
      component: LoginView
    },
    {
      path: '/dashboard',
      name: 'dashboard',
      component: DashboardView
    },
    {
      path: '/exam',
      name: 'exam',
      component: ExamView
    },
    {
      path: '/exam-results',
      name: 'exam-results',
      component: ExamResultView
    },
    {
      path: '/course',
      name: 'course',
      component: CourseManageView
    },
    {
      path: '/question',
      name: 'question',
      component: QuestionView
    },
    {
      path: '/user',
      name: 'user',
      component: UserView
    },
    {
      path: '/user-learning',
      name: 'user-learning',
      component: UserLearningStatsView
    },
    {
      path: '/posts',
      name: 'posts',
      component: PostView
    },
    {
      path: '/notice',
      name: 'notice',
      component: NoticeView
    }
  ]
})

// Guard: allow /login always; otherwise require token
router.beforeEach((to, from, next) => {
  const token = localStorage.getItem('admin-token')

  if (to.path === '/login') {
    next()
    return
  }

  if (!token) {
    next('/login')
    return
  }

  next()
})

export default router
