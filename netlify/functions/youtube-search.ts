// Server-side proxy: keeps YOUTUBE_API_KEY secret, validates input, handles quota errors.
const hits = new Map<string, number[]>()
const H = {'Content-Type':'application/json','Access-Control-Allow-Origin':'*'}
const out = (statusCode:number, body:unknown) => ({statusCode, headers:H, body:JSON.stringify(body)})
export const handler = async (event:any) => {
  const key = process.env.YOUTUBE_API_KEY
  if (!key) return out(500,{error:'YOUTUBE_API_KEY is not configured on the server.'})
  const ip = event.headers?.['x-nf-client-connection-ip'] || 'anon'
  const now = Date.now(); const recent = (hits.get(ip)||[]).filter(t=>now-t<60000)
  if (recent.length>=30) return out(429,{error:'Too many searches. Wait a minute and try again.'})
  hits.set(ip,[...recent,now])
  const p = event.queryStringParameters || {}
  const q = String(p.q||'').trim()
  if (q.length<2 || q.length>100) return out(400,{error:'Search must be 2–100 characters.'})
  const order = p.order==='date' ? 'date' : 'relevance'
  const u = new URL('https://www.googleapis.com/youtube/v3/search')
  u.searchParams.set('part','snippet'); u.searchParams.set('type','video')
  u.searchParams.set('videoEmbeddable','true'); u.searchParams.set('videoCategoryId','10')
  u.searchParams.set('maxResults','20'); u.searchParams.set('order',order); u.searchParams.set('q',q)
  if (order==='date') u.searchParams.set('publishedAfter', new Date(now-30*864e5).toISOString())
  if (p.pageToken && /^[\w-]{1,100}$/.test(p.pageToken)) u.searchParams.set('pageToken',p.pageToken)
  u.searchParams.set('key',key)
  try {
    const r = await fetch(u); const j:any = await r.json()
    if (!r.ok) {
      const quota = j?.error?.errors?.some((e:any)=>e.reason==='quotaExceeded')
      return out(quota?429:502,{error: quota?'YouTube daily search quota is used up. Try again tomorrow.':(j?.error?.message||'YouTube API error')})
    }
    const items = (j.items||[]).filter((i:any)=>i.id?.videoId).map((i:any)=>({id:i.id.videoId,title:i.snippet.title,channel:i.snippet.channelTitle,thumb:i.snippet.thumbnails?.medium?.url||i.snippet.thumbnails?.default?.url,published:i.snippet.publishedAt}))
    return out(200,{items,nextPageToken:j.nextPageToken||null})
  } catch { return out(502,{error:'Could not reach YouTube.'}) }
}
