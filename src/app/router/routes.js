import DonationLayout from '@/shared/layouts/DonationLayout.vue'

export const routes = [
  {
    path: '/login',
    name: 'login',
    component: () => import('@/features/auth/views/LoginView.vue'),
  },
  {
    path: '/verify',
    name: 'verify-code',
    component: () => import('@/features/auth/views/VerifyCodeView.vue'),
  },
  {
    // Public OBS overlay — auth'siz, layout'siz (shaffof fon)
    path: '/overlay/:token',
    name: 'overlay',
    component: () => import('@/features/streamer/views/OverlayView.vue'),
  },
  {
    // Public streamer donat sahifasi — auth'siz ko'rish
    path: '/s/:public_id',
    name: 'streamer-public',
    component: () => import('@/features/streamer/views/StreamerPublicView.vue'),
  },
  {
    // SSO qabul — n20'dan ?code= bilan (bir martalik, 60s)
    path: '/sso',
    name: 'sso',
    component: () => import('@/features/auth/views/SsoView.vue'),
  },
  {
    // To'lovdan qaytish/holat sahifasi (Payme return URL)
    path: '/pay/:intentId',
    name: 'pay-status',
    component: () => import('@/features/wallet/views/PaymentStatusView.vue'),
  },

  {
    path: '/',
    component: DonationLayout,
    children: [
      { path: '', name: 'home', component: () => import('@/features/home/views/HomeView.vue') },
      // Streamer qidiruvi — "Donat yuborish" (auth'siz)
      { path: 'find', name: 'find', component: () => import('@/features/streamer/views/FindStreamerView.vue') },
      // Huquqiy hujjatlar (matn — src/content/legal, egasidan) va aloqa
      { path: 'legal/:doc(offer|payment|security|privacy|rules)', name: 'legal', component: () => import('@/features/legal/views/LegalView.vue') },
      { path: 'contacts', name: 'contacts', component: () => import('@/features/legal/views/ContactsView.vue') },
      { path: 'hub', name: 'hub', component: () => import('@/features/donations/views/DonationHubView.vue'), meta: { requiresAuth: true } },
      { path: 'cabinet', name: 'cabinet', component: () => import('@/features/streamer/views/CabinetView.vue'), meta: { requiresAuth: true } },
      { path: 'profile', name: 'profile', component: () => import('@/features/profile/views/ProfileView.vue'), meta: { requiresAuth: true } },
    ],
  },

  { path: '/:pathMatch(.*)*', redirect: '/' },
]
