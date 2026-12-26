# Huquqiy matnlar

Har hujjat alohida faylda. Matn, versiya va sana toʻldirilmaguncha sahifada
"Matn tez orada" turadi, `npm run build` esa buni ogohlantiradi.

```js
export default {
  slug: 'offer',
  title: 'Ommaviy oferta',
  version: '1.0',
  effective: '2027-01-15',
  body: [
    { h: '1. Umumiy qoidalar' },              // sarlavha
    { p: 'Paragraf matni.' },                 // paragraf
    { ul: ['Birinchi band', 'Ikkinchi band'] },  // roʻyxat
    { ol: ['Birinchi qadam', 'Ikkinchi qadam'] }, // raqamli roʻyxat
  ],
}
```

- HTML yozilmaydi: matn qanday kiritilsa, shunday chiqadi.
- `offer` yoki `rules` versiyasi oʻzgarsa, tasdiqlangan strimerlardan rozilik
  qayta soʻraladi. Imlo xatosi uchun versiyani oshirmang.
- Versiya qisqa boʻlsin (`1.0`, `1.1`).
