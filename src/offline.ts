import type {Song} from './lib'
const DB='sangeet-offline',ST='tracks'
const open=()=>new Promise<IDBDatabase>((res,rej)=>{const r=indexedDB.open(DB,1);r.onupgradeneeded=()=>r.result.createObjectStore(ST,{keyPath:'id'});r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})
const tx=async<T>(mode:IDBTransactionMode,f:(s:IDBObjectStore)=>IDBRequest<T>)=>{const db=await open();return new Promise<T>((res,rej)=>{const r=f(db.transaction(ST,mode).objectStore(ST));r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error)})}
const urls=new Map<string,string>()
export async function save(s:Song,blob:Blob){ try{await navigator.storage?.persist?.()}catch{}; await tx('readwrite',st=>st.put({id:s.id,title:s.title,channel:s.channel,thumb:s.thumb,blob,added:Date.now()})) }
export async function list():Promise<Song[]>{ const all=await tx<any[]>('readonly',st=>st.getAll()); return all.sort((a,b)=>b.added-a.added).map(r=>({id:r.id,title:r.title,channel:r.channel,thumb:r.thumb,src:'blob'})) }
export const ids=async()=>{try{return (await tx<IDBValidKey[]>('readonly',st=>st.getAllKeys())).map(String)}catch{return [] as string[]}}
export async function url(id:string):Promise<string|null>{ try{ if(urls.has(id))return urls.get(id)!; const r:any=await tx('readonly',st=>st.get(id)); if(!r)return null; const u=URL.createObjectURL(r.blob); urls.set(id,u); return u }catch{return null} }
export async function remove(id:string){ await tx('readwrite',st=>st.delete(id)); const u=urls.get(id); if(u){URL.revokeObjectURL(u);urls.delete(id)} }
