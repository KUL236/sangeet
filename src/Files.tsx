import {useEffect,useRef,useState} from 'react'
import {Upload,Trash2} from 'lucide-react'
import * as off from './offline'
import {Song,uid} from './lib'
export default function Files({play,setMsg,onChange}:{play:(l:Song[],i:number)=>void;setMsg:(m:string)=>void;onChange:()=>void}){
  const [items,setItems]=useState<Song[]>([]); const inp=useRef<HTMLInputElement>(null)
  const load=async()=>setItems(await off.list().catch(()=>[]))
  useEffect(()=>{load()},[])
  const add=async(files:FileList|null)=>{ if(!files)return; let n=0
    for(const f of Array.from(files)){
      if(!f.type.startsWith('audio/')){setMsg(`${f.name} is not an audio file.`);continue}
      try{await off.save({id:'loc_'+uid(),title:f.name.replace(/\.[^.]+$/,''),channel:'My file',thumb:'/favicon.svg'},f);n++}catch{setMsg('Could not store the file (storage full or blocked).')} }
    if(n)setMsg(`${n} file(s) saved on this device. They play without internet.`); await load(); onChange() }
  return <section><h2 className="text-xl font-semibold mb-1">Downloads & My files</h2>
    <p className="text-xs text-neutral-400 mb-4">Stored only on this device. Upload audio you own or have the rights to, or save downloadable Audius tracks. These play offline.</p>
    <input ref={inp} type="file" accept="audio/*" multiple hidden onChange={e=>{add(e.target.files);e.target.value=''}}/>
    <button onClick={()=>inp.current?.click()} className="flex items-center gap-2 bg-brand text-black rounded-full px-5 py-2 text-sm font-medium mb-4"><Upload size={16}/>Add audio files</button>
    {items.length===0&&<p className="text-sm text-neutral-400">Nothing saved yet.</p>}
    <div className="space-y-1">{items.map((s,i)=><div key={s.id} className="flex items-center gap-3 bg-card/60 hover:bg-card rounded-lg p-2">
      <button onClick={()=>play(items,i)} className="flex items-center gap-3 flex-1 min-w-0 text-left"><img src={s.thumb} onError={e=>{e.currentTarget.src='/favicon.svg'}} alt="" className="h-12 w-12 rounded object-cover shrink-0 bg-black/30"/><span className="min-w-0"><span className="block truncate text-sm">{s.title}</span><span className="block truncate text-xs text-neutral-400">{s.channel}</span></span></button>
      <button aria-label="Delete from device" onClick={async()=>{await off.remove(s.id);await load();onChange()}}><Trash2 size={18} className="text-neutral-400"/></button></div>)}</div></section>
}
