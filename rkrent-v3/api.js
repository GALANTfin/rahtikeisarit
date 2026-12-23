// The public key authorises only the explicitly granted RPC functions.
export const demo = Object.freeze({
  url: 'https://qanzybnydcsvqxjcrjeo.supabase.co/rest/v1/rpc/',
  key: 'sb_publishable_P7TzcUh8aR64TnwWmtKkqw_k59SGNhO',
  personalData: false,
})
export async function rpc(name, params = {}) {
  const controller = new AbortController()
  const timer = setTimeout(() => controller.abort(), 12000)
  try {
    const res = await fetch(demo.url + name, {
      method: 'POST',
      headers: { apikey: demo.key, 'Content-Type': 'application/json' },
      body: JSON.stringify(params),
      signal: controller.signal,
    })
    if (!res.ok) throw Error('Yhteysvirhe')
    return await res.json()
  } finally {
    clearTimeout(timer)
  }
}
