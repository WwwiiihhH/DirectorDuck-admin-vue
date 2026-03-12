// src/main.js
import { createApp } from 'vue'
import App from './App.vue'
import router from './router'

// 1. 引入 Element Plus 核心库
import ElementPlus from 'element-plus'
// 2. 引入 Element Plus 样式（这一句最重要，没它就是你现在的样子）
import 'element-plus/dist/index.css'
// 3. 引入全局样式覆盖 (必须在 Element Plus 后引入以保证优先级)
import './assets/base.css'
// 4. 引入图标
import * as ElementPlusIconsVue from '@element-plus/icons-vue'

const app = createApp(App)

app.use(router)
// 4. 注册 Element Plus
app.use(ElementPlus)

// 5. 注册图标
for (const [key, component] of Object.entries(ElementPlusIconsVue)) {
  app.component(key, component)
}

app.mount('#app')