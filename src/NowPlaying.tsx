import {useState} from 'react'
import {ChevronDown,Play,Pause,SkipBack,SkipForward,Shuffle,Repeat,Repeat1,Heart,MessageCircle,Volume2} from 'lucide-react'
import {Song} from './lib'
const fmt=(s:number)=>isFinite(s)&&s>0?`${Math.floor(s/60)}:${String(Math.floor(s%60)).padStart(2,'0')}`:'0:00'
type P={video?:boolean;song:Song;playing:boolean;t:number;d:number;seek:(v:number)=>void;toggle:()=>void;next:()=>void;prev:()=>void;shuffle:boolean;setShuffle:(b:boolean)=>void;repeat:'off'|'all'|'one';cycleRepeat:()=>void;fav:boolean;toggleFav:()=>void;queue:Song[];idx:number;pick:(i:number)=>void;close:()=>void;openComments:()=>void;setVol:(v:number)=>void}
export default function NowPlaying(p:P){
  const [vol,setVol]=useState(1)
  const on='text-brand', off='text-neutral-300'
  return <div className="fixed inset-0 z-50 bg-gradient-to-b from-[#0f3d2a] via-bg to-bg overflow-y-auto" style={{paddingTop:'env(safe-area-inset-top)',paddingBottom:'env(safe-area-inset-bottom)'}}>
    <div className={`mx-auto max-w-md md:max-w-4xl px-6 py-4 ${p.video?'pb-64 ':''}md:grid md:grid-cols-2 md:gap-12 md:items-start`}>
      <div>
        <div className="flex items-center justify-between"><button aria-label="Close player view" onClick={p.close}><ChevronDown size={30}/></button><p className="text-[11px] tracking-[.25em] text-neutral-300">NOW PLAYING</p><span className="w-7"/></div>
        {p.video?<div className="mt-6 rounded-2xl bg-card p-4 text-sm text-neutral-300">The video plays in the small YouTube box (drag it anywhere). Use the controls below to control it.</div>:<img src={p.song.thumb} alt="" className="mt-6 w-full aspect-square object-cover rounded-2xl shadow-2xl bg-card"/>}
        <div className="mt-6 flex items-center gap-3"><div className="min-w-0 flex-1"><p className="text-xl font-semibold line-clamp-2">{p.song.title}</p><p className="text-sm text-neutral-400 truncate">{p.song.channel}</p></div>
          <button aria-label="Favourite" onClick={p.toggleFav}><Heart size={26} className={p.fav?'fill-brand text-brand':'text-neutral-300'}/></button></div>
        <input type="range" aria-label="Seek" min={0} max={p.d||1} step={0.5} value={Math.min(p.t,p.d||1)} onChange={e=>p.seek(+e.target.value)} className="w-full accent-green-500 mt-5"/>
        <div className="flex justify-between text-xs text-neutral-400 -mt-1"><span>{fmt(p.t)}</span><span>{fmt(p.d)}</span></div>
        <div className="flex items-center justify-between mt-4">
          <button aria-label="Shuffle" onClick={()=>p.setShuffle(!p.shuffle)} className={p.shuffle?on:off}><Shuffle size={24}/></button>
          <button aria-label="Previous" onClick={p.prev}><SkipBack size={34}/></button>
          <button aria-label={p.playing?'Pause':'Play'} onClick={p.toggle} className="h-16 w-16 rounded-full bg-white text-black flex items-center justify-center">{p.playing?<Pause size={28}/>:<Play size={28} className="ml-1"/>}</button>
          <button aria-label="Next" onClick={p.next}><SkipForward size={34}/></button>
          <button aria-label="Repeat" onClick={p.cycleRepeat} className={p.repeat==='off'?off:on}>{p.repeat==='one'?<Repeat1 size={24}/>:<Repeat size={24}/>}</button></div>
        <div className="flex items-center gap-3 mt-6"><Volume2 size={18} className="text-neutral-400 hidden md:block"/><input type="range" aria-label="Volume" min={0} max={1} step={0.05} value={vol} onChange={e=>{setVol(+e.target.value);p.setVol(+e.target.value)}} className="hidden md:block flex-1 accent-green-500"/>
          <button onClick={p.openComments} className="ml-auto flex items-center gap-2 text-sm bg-card rounded-full px-4 py-2"><MessageCircle size={16}/>Comments</button></div>
      </div>
      <div className="mt-8 md:mt-14"><h3 className="font-semibold mb-2">Up next</h3>
        {p.queue.slice(0,50).map((s,i)=><button key={s.id+i} onClick={()=>p.pick(i)} className={`flex items-center gap-3 w-full p-2 rounded-lg text-left ${i===p.idx?'bg-white/10':'hover:bg-white/5'}`}><img src={s.thumb} alt="" loading="lazy" className="h-10 w-10 rounded object-cover shrink-0"/><span className="min-w-0"><span className={`block text-sm truncate ${i===p.idx?'text-brand':''}`}>{s.title}</span><span className="block text-xs text-neutral-400 truncate">{s.channel}</span></span></button>)}</div>
    </div></div>
}
