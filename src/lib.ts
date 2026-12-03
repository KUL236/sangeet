import {useEffect,useState} from 'react'
import {createClient} from '@supabase/supabase-js'
export type Song={id:string;title:string;channel:string;thumb:string;published?:string;src?:string;dl?:boolean}
export type Playlist={id:string;name:string;description:string;songs:Song[];visibility:'private'|'public'}
const SU=(import.meta.env.VITE_SUPABASE_URL||'').trim(), SK=(import.meta.env.VITE_SUPABASE_ANON_KEY||'').trim()
export const envStatus={url:!!SU,key:!!SK}
export const supabase = SU&&SK ? createClient(SU,SK) : null
const API=(import.meta.env.VITE_API_BASE||'')+'/.netlify/functions/youtube-search'
const cache=new Map<string,{items:Song[];nextPageToken:string|null}>(); const inflight=new Map<string,Promise<any>>()
export const decode=(s:string)=>{const t=document.createElement('textarea');t.innerHTML=s;return t.value}
export function ytSearch(q:string,pageToken?:string){
  const order=/\b(new|latest|naye|naya|recent)\b/i.test(q)?'date':'relevance'
  const k=`${q.toLowerCase()}|${order}|${pageToken||''}`
  if(cache.has(k))return Promise.resolve(cache.get(k)!)
  if(inflight.has(k))return inflight.get(k)!
  const p=fetch(`${API}?`+new URLSearchParams({q,order,...(pageToken?{pageToken}:{})})).then(async r=>{
    const j=await r.json().catch(()=>({error:'Search service is not reachable. Run with Netlify (netlify dev) or deploy.'}))
    if(!r.ok)throw new Error(j.error||'Search failed'); j.items=j.items.map((s:Song)=>({...s,title:decode(s.title)})); cache.set(k,j); return j
  }).finally(()=>inflight.delete(k)); inflight.set(k,p); return p
}
export function useLS<T>(k:string,init:T){
  const [v,s]=useState<T>(()=>{try{return JSON.parse(localStorage.getItem(k)||'')??init}catch{return init}})
  useEffect(()=>localStorage.setItem(k,JSON.stringify(v)),[k,v]); return [v,s] as const
}
export const uid=()=>crypto.randomUUID()

// ---- Audius (audio-only streaming of independent artists' tracks) ----
const AUD='https://api.audius.co/v1'; const APP=import.meta.env.VITE_AUDIUS_APP_NAME||'SangeetApp'
export const audiusSrc=(id:string)=>`${AUD}/tracks/${id}/stream?app_name=${APP}`
const toSong=(t:any):Song=>({id:'au_'+t.id,title:t.title,channel:t.user?.name||'Unknown artist',thumb:t.artwork?.['480x480']||t.artwork?.['150x150']||'/favicon.svg',published:t.release_date||t.created_at,src:audiusSrc(t.id),dl:t.is_downloadable===true})
async function audius(path:string,params:Record<string,string>){
  const r=await fetch(`${AUD}${path}?`+new URLSearchParams({...params,app_name:APP}))
  if(!r.ok)throw new Error('Audius is not reachable right now ('+r.status+').')
  const raw:any[]=(await r.json()).data||[]
  return {items:raw.filter(t=>t.is_streamable!==false).map(toSong),raw:raw.length}
}
export type Source='audius'|'youtube'
export async function search(src:Source,q:string,token?:string):Promise<{items:Song[];nextPageToken:string|null}>{
  if(src==='youtube')return ytSearch(q,token)
  const off=+(token||0); const r=await audius('/tracks/search',{query:q,limit:'20',offset:String(off)})
  return {items:r.items,nextPageToken:r.raw>=20?String(off+20):null}
}
export const audiusTrending=async()=>(await audius('/tracks/trending',{limit:'12'})).items

export async function downloadAudius(s:Song){
  const r=await fetch(`${AUD}/tracks/${s.id.slice(3)}/download?app_name=${APP}`)
  if(!r.ok)throw new Error('The artist has not allowed downloads for this track ('+r.status+')')
  const b=await r.blob()
  if(b.size<1000||b.type.includes('json')||b.type.includes('html'))throw new Error('Audius did not return an audio file')
  return new Blob([b],{type:b.type&&b.type!=='application/octet-stream'?b.type:'audio/mpeg'})
}
