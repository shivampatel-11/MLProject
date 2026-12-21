// src/api.js  — all backend calls go through here
const BASE =
  import.meta.env.VITE_API_URL ||
  (import.meta.env.DEV ? '/api' : 'https://mlproject-vzn4.onrender.com/api')

async function req(path, opts = {}, retries = 2) {
  for (let attempt = 0; attempt <= retries; attempt++) {
    try {
      const res = await fetch(BASE + path, opts)
      if (!res.ok) throw new Error(`API ${path} -> ${res.status}`)
      return res.json()
    } catch (err) {
      const isNetworkError = err instanceof TypeError || /failed to fetch/i.test(err.message)
      if (!isNetworkError || attempt === retries) {
        if (isNetworkError) {
          throw new Error('Backend is still waking up on Render. Please wait a few seconds and try again.')
        }
        throw err
      }
      await new Promise(r => setTimeout(r, 3000))
    }
  }
}

export const api = {
  health:          ()       => req('/health'),
  overview:        ()       => req('/overview'),
  dataset:         (p,ps,s) => req(`/dataset?page=${p}&page_size=${ps}&search=${encodeURIComponent(s)}`),
  datasetStats:    ()       => req('/dataset/stats'),
  modelPerformance:()       => req('/model/performance'),
  modelImportance: ()       => req('/model/importance'),
  predict:         (body)   => req('/predict', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  }),
}
