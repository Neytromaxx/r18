import { createApp } from 'vue'
import { createPinia } from 'pinia'

import App from './App.vue'
import router from './app/router'

// vue-sonner 2 uslubni oʻzi qoʻshmaydi — busiz toastlar koʻrinmaydi
import 'vue-sonner/style.css'
import './shared/styles/reset.css'
import './shared/styles/tokens.css'
import './shared/styles/global.css'

const app = createApp(App)

app.use(createPinia())
app.use(router)
app.mount('#app')
