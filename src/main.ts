import "@/style/main.css"

import { createApp } from 'vue'
import App from './App.vue'

import { createPinia } from "pinia" 

import "@/assets/ThemeChange/iconfont.css"

const app = createApp(App)

const pinia = createPinia()

app.use(pinia)

app.mount('#app')
