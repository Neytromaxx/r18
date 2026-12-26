// Backend xatosi: { error: { code, message, details: { fields } } }
export function errText(e, fallback = 'Xatolik yuz berdi') {
  return e?.response?.data?.error?.message || e?.response?.data?.detail || fallback
}
export function errCode(e) {
  return e?.response?.data?.error?.code || null
}
export function errFields(e) {
  const f = e?.response?.data?.error?.details?.fields
  return Array.isArray(f) ? f : []
}
