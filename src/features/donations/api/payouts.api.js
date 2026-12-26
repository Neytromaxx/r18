import { api } from '@/app/api/client'

export const payoutsApi = {
  // GET /payouts/me — balanslar, shartlar va hozir soʻrov yuborish mumkinmi
  me() {
    return api.get('/payouts/me')
  },
  // GET /payouts/requests — soʻrovlar tarixi (kartaning faqat oxirgi 4 raqami)
  requests(params) {
    return api.get('/payouts/requests', { params })
  },
  // POST /payouts/requests — 🔴 karta raqami faqat shu soʻrov tanasida ketadi
  create({ amount, cardNumber, cardHolder }, idempotencyKey) {
    return api.post(
      '/payouts/requests',
      { amount, card_number: cardNumber, card_holder: cardHolder },
      { headers: { 'Idempotency-Key': idempotencyKey } },
    )
  },
  // POST /payouts/requests/{id}/cancel — faqat hali jarayonga olinmagan soʻrov
  cancel(id) {
    return api.post(`/payouts/requests/${id}/cancel`)
  },
}
