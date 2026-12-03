import {useCallback,useEffect,useRef,useState} from 'react'
import type {PointerEvent as RPE} from 'react'
import {Home,Search,Heart,Clock,ListMusic,Flame,Sparkles,Settings,Play,Pause,SkipBack,SkipForward,Plus,Trash2,ArrowUp,ArrowDown,X,LogIn,Music2,Mail,Lock,Eye,EyeOff,Pencil,MessageCircle,Download} from 'lucide-react'
import * as cloud from './sync'
import Comments from './Comments'
import NowPlaying from './NowPlaying'
import Splash from './Splash'
import Logo from './Logo'
import {Song,Playlist,ytSearch,useLS,uid,supabase,envStatus,search,audiusTrending,Source,downloadAudius} from './lib'
import * as off from './offline'
import Files from './Files'
declare global{interface Window{YT:any;onYouTubeIframeAPIReady:()=>void}}
type Page=string
const NAV:[string,string,any,string?][]=[['home','Home',Home],['search','Search',Search],['q:Hindi songs','Hindi',Music2,'Hindi songs'],['q:Punjabi songs','Punjabi',Music2],['q:English songs','English',Music2],['q:Trending songs','Trending',Flame],['q:New songs','New Releases',Sparkles],['q:Romantic songs','Romantic',Heart],['q:Sad songs','Sad',Music2],['q:Workout music','Workout',Flame]]
const LIB:[string,string,any][]=[['files','Downloads',Download],['playlists','My Playlists',ListMusic],['favorites','Favourites',Heart],['recent','Recently Played',Clock]]
const ARTISTS=['Arijit Singh','AP Dhillon','Sidhu Moose Wala','Diljit Dosanjh']

export default function App(){
  const [page,setPage]=useState<Page>(location.hash.startsWith('#/p/')?'shared:'+location.hash.slice(4):'home')
  const [fav,setFav]=useLS<Song[]>('fav',[]); const [recent,setRecent]=useLS<(Song&{at:string})[]>('recent',[])
  const [lists,setLists]=useLS<Playlist[]>('lists',[]); const [hist,setHist]=useLS<string[]>('hist',[])
  const [queue,setQueue]=useState<Song[]>([]); const [idx,setIdx]=useState(-1); const [playing,setPlaying]=useState(false)
  const [user,setUser]=useState<string|null>(null); const [me,setMe]=useState<string|null>(null); const [cmt,setCmt]=useState(false); const [auth,setAuth]=useState(false); const [msg,setMsg]=useState('')
  const [ready,setReady]=useState(!!window.YT?.Player); const pl=useRef<any>(null); const host=useRef<HTMLDivElement>(null); const audio=useRef<HTMLAudioElement>(null); const [prog,setProg]=useState({t:0,d:0}); const [source,setSource]=useLS<Source>('source','audius'); const [np,setNp]=useState(false); const [box,setBox]=useState<{x:number;y:number}|null>(null); const [saved,setSaved]=useState<Set<string>>(new Set()); const refreshSaved=()=>off.ids().then(a=>setSaved(new Set(a))); useEffect(()=>{refreshSaved()},[]); useEffect(()=>{if(!msg)return;const t=setTimeout(()=>setMsg(''),3500);return()=>clearTimeout(t)},[msg]); const [shuffle,setShuffle]=useState(false); const [repeat,setRepeat]=useState<'off'|'all'|'one'>('off'); const nx=useRef<(a?:boolean)=>void>(()=>{})
  const cur=queue[idx]
  useEffect(()=>{ if(window.YT?.Player)return; const t=document.createElement('script'); t.src='https://www.youtube.com/iframe_api'; document.head.appendChild(t); window.onYouTubeIframeAPIReady=()=>setReady(true)},[])
  const setS=(u:any)=>{setUser(u?.email??null);setMe(u?.id??null)}
  useEffect(()=>{ supabase?.auth.getSession().then(({data})=>setS(data.session?.user)); const s=supabase?.auth.onAuthStateChange((_e,x)=>setS(x?.user)); return()=>s?.data.subscription.unsubscribe()},[])
  const snap=useRef<{fav:string;lists:Record<string,string>;rec:string}>({fav:'',lists:{},rec:''}); const synced=useRef(false); const prev=useRef<string|null>(null)
  const isId=(x:string)=>/^[0-9a-f-]{36}$/i.test(x)
  useEffect(()=>{ synced.current=false
    if(!me){ if(prev.current){setFav([]);setLists([]);setRecent([])} prev.current=null; return }
    prev.current=me
    ;(async()=>{ try{
      const c=await cloud.pull(me); let L=c.lists, F=c.fav
      if((lists.length||fav.length)&&localStorage.getItem('imp:'+me)!=='1'){
        if(confirm(`Import ${lists.length} playlist(s) and ${fav.length} favourite(s) saved on this device into your account?\n\nCancel = they will not be imported.`)){
          const ids=new Set(L.map(x=>x.id)); L=[...L,...lists.map(l=>({...l,id:isId(l.id)&&!ids.has(l.id)?l.id:uid()}))]
          F=[...F,...fav.filter(f=>!F.some(x=>x.id===f.id))] }
        localStorage.setItem('imp:'+me,'1') }
      snap.current={fav:c.fav.map(x=>x.id).join(),lists:Object.fromEntries(c.lists.map(l=>[l.id,JSON.stringify(l)])),rec:c.recent[0]?c.recent[0].id+c.recent[0].at:''}
      setFav(F);setLists(L);setRecent(c.recent); synced.current=true
    }catch(e:any){setMsg('Cloud sync failed: '+e.message)} })()
  },[me])
  useEffect(()=>{ if(!me||!synced.current)return; const k=fav.map(x=>x.id).join(); const o=snap.current.fav; if(k===o)return
    const old=new Set(o.split(',').filter(Boolean)); const now=new Set(fav.map(x=>x.id)); snap.current.fav=k
    fav.filter(x=>!old.has(x.id)).forEach(x=>cloud.addFav(me,x).catch(e=>setMsg(e.message))); old.forEach(i=>{if(!now.has(i))cloud.delFav(me,i).catch(e=>setMsg(e.message))}) },[fav])
  useEffect(()=>{ if(!me||!synced.current)return
    const h=setTimeout(()=>{ const s=snap.current.lists; const now:Record<string,string>={}
      lists.forEach(l=>{const j=JSON.stringify(l); now[l.id]=j; if(s[l.id]!==j)cloud.saveList(me,l).catch(e=>setMsg('Save failed: '+e.message))})
      Object.keys(s).forEach(id=>{if(!now[id])cloud.delList(id).catch(e=>setMsg(e.message))}); snap.current.lists=now },600)
    return()=>clearTimeout(h) },[lists])
  useEffect(()=>{ if(!me||!synced.current)return; const t=recent[0]; const k=t?t.id+t.at:''; if(k===snap.current.rec)return; snap.current.rec=k
    ;(t?cloud.addRecent(me,t,t.at):cloud.clearRecent(me)).catch(e=>setMsg(e.message)) },[recent])
  const next=useCallback((auto=false)=>{
    const a=audio.current
    if(auto&&cur&&(repeat==='one'||(repeat!=='off'&&queue.length===1))){if(cur.src&&a){a.currentTime=0;a.play()}else{pl.current?.seekTo?.(0,true);pl.current?.playVideo?.()}return}
    if(shuffle&&queue.length>1){let j=idx;while(j===idx)j=Math.floor(Math.random()*queue.length);setIdx(j);return}
    if(idx<queue.length-1)setIdx(idx+1); else if(repeat==='all'&&queue.length)setIdx(0)
  },[idx,queue,shuffle,repeat,cur?.id]); nx.current=next
  useEffect(()=>{ if(!cur||cur.src)return; const h=setInterval(()=>{const q=pl.current; if(q?.getCurrentTime)setProg({t:q.getCurrentTime()||0,d:q.getDuration?.()||0})},500); return()=>clearInterval(h)},[cur?.id])
  const seekTo=(v:number)=>{ if(cur?.src){if(audio.current)audio.current.currentTime=v}else pl.current?.seekTo?.(v,true) }
  const togglePlay=()=>cur?.src?(playing?audio.current?.pause():audio.current?.play()):(playing?pl.current?.pauseVideo():pl.current?.playVideo())
  const startDrag=(e:RPE)=>{ const r=(e.currentTarget.parentElement as HTMLElement).getBoundingClientRect(); const dx=e.clientX-r.left, dy=e.clientY-r.top
    const mv=(m:PointerEvent)=>setBox({x:Math.max(0,Math.min(innerWidth-r.width,m.clientX-dx)),y:Math.max(0,Math.min(innerHeight-r.height,m.clientY-dy))})
    const up=()=>{removeEventListener('pointermove',mv);removeEventListener('pointerup',up)}; addEventListener('pointermove',mv); addEventListener('pointerup',up) }
  const goPrev=()=>{ if(cur?.src&&audio.current&&audio.current.currentTime>3){audio.current.currentTime=0;return} if(idx>0)setIdx(idx-1) }
  useEffect(()=>{ if(!cur)return
    if(cur.src){ try{pl.current?.destroy?.()}catch{} pl.current=null; const a=audio.current; let dead=false
      off.url(cur.id).then(u=>{ if(dead||!a)return; const src=u||(cur.src==='blob'?'':cur.src||''); if(!src){setMsg('This saved file is missing from the device.');return} a.src=src; a.play().catch(()=>setMsg('Tap play to start the track.')) })
      return()=>{dead=true} }
    audio.current?.pause()
    if(!ready)return
    if(pl.current?.loadVideoById){pl.current.loadVideoById(cur.id);return}
    if(!host.current)return; host.current.innerHTML=''; const el=document.createElement('div'); host.current.appendChild(el)
    pl.current=new window.YT.Player(el,{width:'100%',height:'100%',videoId:cur.id,playerVars:{autoplay:1,playsinline:1,rel:0},events:{
      onStateChange:(e:any)=>{setPlaying(e.data===1); if(e.data===0)nx.current(true)},
      onError:()=>{setMsg('This video cannot be played in embedded mode. Skipping.'); nx.current()}}})
  },[ready,cur?.id])
  useEffect(()=>{ if(!cur?.src||!('mediaSession' in navigator))return
    const m=navigator.mediaSession; m.metadata=new MediaMetadata({title:cur.title,artist:cur.channel,artwork:cur.thumb?[{src:cur.thumb}]:[]})
    m.setActionHandler('play',()=>audio.current?.play()); m.setActionHandler('pause',()=>audio.current?.pause())
    m.setActionHandler('nexttrack',()=>nx.current()); m.setActionHandler('previoustrack',()=>setIdx(i=>Math.max(0,i-1))) },[cur?.id])
  const play=(l:Song[],i:number)=>{setQueue(l);setIdx(i);setRecent(r=>[{...l[i],at:new Date().toISOString()},...r.filter(x=>x.id!==l[i].id)].slice(0,50))}
  const closePlayer=()=>{setNp(false);audio.current?.pause();audio.current?.removeAttribute('src');try{pl.current?.destroy?.()}catch{} pl.current=null;if(host.current)host.current.innerHTML='';setCmt(false);setQueue([]);setIdx(-1);setPlaying(false)}
  const isFav=(s:Song)=>fav.some(f=>f.id===s.id)
  const toggleFav=(s:Song)=>{setMsg(isFav(s)?'Removed from Liked songs':'Added to Liked songs');setFav(f=>isFav(s)?f.filter(x=>x.id!==s.id):[s,...f])}
  const addTo=(pid:string,songs:Song[])=>setLists(L=>L.map(p=>p.id===pid?{...p,songs:[...p.songs,...songs.filter(s=>!p.songs.some(x=>x.id===s.id))]}:p))
  const createList=(songs:Song[])=>{const name=prompt('Playlist name?');if(!name?.trim())return;const id=uid();setLists(L=>[...L,{id,name:name.trim(),description:'',songs,visibility:'private'}]);setMsg(`Saved “${name.trim()}”`)}
  const saveOffline=async(s:Song)=>{ try{
    if(saved.has(s.id)){await off.remove(s.id);setMsg('Removed from this device.')}
    else{setMsg('Downloading…');await off.save(s,await downloadAudius(s));setMsg('Saved. Plays without internet (see Downloads).')}
    refreshSaved() }catch(e:any){setMsg('Could not save: '+e.message)} }
  const ctx={saved,saveOffline,source,setSource,play,fav:isFav,toggleFav,lists,addTo,createList,go:setPage,hist,setHist}
  const [q,qs]=page.startsWith('q:')?[page.slice(2),1]:['',0]
  return <div className="h-[100dvh] flex bg-bg overflow-hidden">
    <Splash/>
    <aside className="hidden md:flex w-60 shrink-0 bg-gradient-to-b from-[#1c1c1c] to-[#141414] border-r border-white/5 flex-col p-5 overflow-y-auto scroll">
      <div className="flex items-center gap-3 mb-8"><Logo size={38}/><div className="leading-tight"><p className="text-xl font-semibold italic tracking-tight">Sangeet</p><p className="text-[9px] text-brand tracking-[.22em]">SPOTIFY FROM MEESHO</p></div></div>
      <p className="text-xs text-neutral-500 mb-2 px-3">Menu</p>{NAV.map(([k,l,I])=><Item key={k} on={page===k} click={()=>setPage(k)} I={I} l={l}/>)}
      <p className="text-xs text-neutral-500 mt-6 mb-2 px-3">Library</p>{LIB.map(([k,l,I])=><Item key={k} on={page===k} click={()=>setPage(k)} I={I} l={l}/>)}
      <Item on={page==='info'} click={()=>setPage('info')} I={Settings} l="Settings & Legal"/>
    </aside>
    <main className="flex-1 min-w-0 flex flex-col">
      <header className="flex items-center gap-2 md:gap-3 p-3 md:p-4 md:px-6"><span className="md:hidden shrink-0"><Logo size={36}/></span>
        <SearchBox go={t=>setPage('q:'+t)} hist={hist}/>
        <button onClick={()=>user?supabase?.auth.signOut():setAuth(true)} className="flex items-center gap-1.5 text-sm font-medium bg-brand text-black hover:brightness-110 transition rounded-full px-3 md:px-4 h-10 shrink-0 max-w-[40%] md:max-w-none"><LogIn size={16} className="shrink-0"/><span className="truncate">{user?user.split('@')[0]:'Login'}</span></button>
      </header>
      {msg&&<div className="mx-4 mb-2 text-sm bg-card rounded-lg px-3 py-2 flex justify-between"><span>{msg}</span><button onClick={()=>setMsg('')}><X size={16}/></button></div>}
      <div className={`flex-1 overflow-y-auto overflow-x-hidden scroll px-4 ${cur?.src?'pb-40 md:pb-28':cur?'pb-[22rem] md:pb-44':'pb-20 md:pb-8'}`}>
        {page==='home'&&<HomePage {...ctx} recent={recent}/>}
        {qs===1&&<Results key={q+source} q={q} {...ctx}/>}
        {page==='search'&&<p className="text-neutral-400">Type in the search bar above — try “Punjabi songs”, “new songs” or an artist name.</p>}
        {page==='favorites'&&<List title="Favourites" songs={fav} {...ctx} empty="Tap the heart on any song to save it here."/>}
        {page==='recent'&&<><List title="Recently Played" songs={recent} {...ctx} empty="Songs you play show up here."/>{recent.length>0&&<button className="mt-4 text-sm text-brand" onClick={()=>setRecent([])}>Clear history</button>}</>}
        {page==='files'&&<Files play={play} setMsg={setMsg} onChange={refreshSaved}/>}
        {page==='playlists'&&<Lists {...ctx} setLists={setLists} canShare={!!me} setMsg={setMsg}/>}
        {page.startsWith('shared:')&&<Shared id={page.slice(7)} {...ctx}/>}
        {page==='info'&&<Info user={user} uid={me} clear={()=>{setRecent([]);setHist([])}} onDelete={async()=>{if(!supabase||!confirm('Delete your account and all your data permanently?'))return;const {error}=await supabase.rpc('delete_my_account');if(error)setMsg(error.message);else{await supabase.auth.signOut();setMsg('Account deleted.')}}}/>}
      </div>
      <nav className="md:hidden fixed bottom-0 inset-x-0 z-20 h-14 bg-side border-t border-white/5 grid grid-cols-5">{[['home','Home',Home],['search','Search',Search],['favorites','Liked',Heart],['playlists','Library',ListMusic],['info','Settings',Settings]].map(([k,l,I]:any)=><button key={k} onClick={()=>setPage(k)} className={`flex flex-col items-center justify-center gap-0.5 text-[10px] ${page===k?'text-brand':'text-neutral-400'}`}><I size={22}/>{l}</button>)}</nav>
    </main>
    {cur&&!cur.src&&<div className="fixed z-[55] bg-card rounded-xl p-1 shadow-2xl right-3 bottom-[8.5rem] md:bottom-24" style={box?{left:box.x,top:box.y,right:'auto',bottom:'auto'}:undefined}>
      <div onPointerDown={startDrag} className="flex justify-between items-center text-[11px] px-1 pb-1 text-neutral-400 cursor-grab touch-none select-none"><span>YouTube · drag to move</span><button aria-label="Close player" onPointerDown={e=>e.stopPropagation()} onClick={closePlayer}><X size={14}/></button></div>
      <div ref={host} className="w-[200px] h-[200px] bg-black [&_iframe]:w-full [&_iframe]:h-full"/></div>}
    {cur&&<footer className="fixed bottom-14 md:bottom-0 inset-x-0 md:left-60 h-16 md:h-20 bg-side/95 border-t border-white/5 flex items-center gap-3 px-4 z-20">
      <input type="range" aria-label="Seek" min={0} max={prog.d||1} step={0.5} value={Math.min(prog.t,prog.d||1)} onChange={e=>seekTo(+e.target.value)} className="absolute -top-2 inset-x-0 w-full h-4 accent-green-500"/>
      <img src={cur.thumb} className="h-10 w-10 md:h-12 md:w-12 rounded object-cover" alt=""/><div role="button" onClick={()=>setNp(true)} className="min-w-0 flex-1 cursor-pointer"><p className="truncate text-sm">{cur.title}</p><p className="truncate text-xs text-neutral-400">{cur.channel}</p></div>
      <button aria-label="Comments" onClick={()=>setCmt(v=>!v)} className={cmt?'text-brand':''}><MessageCircle/></button>
      <button aria-label="Previous" disabled={idx<1&&!cur.src} onClick={goPrev} className="disabled:opacity-30"><SkipBack/></button>
      <button aria-label={playing?'Pause':'Play'} onClick={()=>cur.src?(playing?audio.current?.pause():audio.current?.play()):(playing?pl.current?.pauseVideo():pl.current?.playVideo())} className="h-10 w-10 rounded-full border-2 border-brand text-brand flex items-center justify-center">{playing?<Pause size={18}/>:<Play size={18}/>}</button>
      <button aria-label="Next" disabled={!shuffle&&repeat==='off'&&idx>=queue.length-1} onClick={()=>next()} className="disabled:opacity-30"><SkipForward/></button><button aria-label="Close player" onClick={closePlayer} className="text-neutral-400"><X size={18}/></button></footer>}
    {cur&&np&&<NowPlaying video={!cur.src} song={cur} playing={playing} t={prog.t} d={prog.d} seek={seekTo} toggle={togglePlay} next={()=>next()} prev={goPrev} shuffle={shuffle} setShuffle={setShuffle} repeat={repeat} cycleRepeat={()=>setRepeat(x=>x==='off'?'all':x==='all'?'one':'off')} fav={isFav(cur)} toggleFav={()=>toggleFav(cur)} queue={queue} idx={idx} pick={setIdx} close={()=>setNp(false)} openComments={()=>{setNp(false);setCmt(true)}} setVol={v=>{if(cur.src){if(audio.current)audio.current.volume=v}else pl.current?.setVolume?.(v*100)}}/>}
    <audio ref={audio} onPlay={()=>setPlaying(true)} onPause={()=>setPlaying(false)} onEnded={()=>nx.current(true)} onTimeUpdate={e=>setProg({t:e.currentTarget.currentTime,d:e.currentTarget.duration||0})} onError={()=>{if(audio.current?.getAttribute('src')){setMsg('Could not stream this track. Skipping.');nx.current()}}}/>
    {cur&&cmt&&<Comments song={cur} uid={me} close={()=>setCmt(false)} signIn={()=>setAuth(true)}/>}
    {auth&&<AuthModal close={()=>setAuth(false)}/>}
  </div>
}
const Item=({on,click,I,l}:any)=><button onClick={click} className={`flex items-center gap-3 py-2 px-3 rounded-lg text-sm text-left transition-colors ${on?'bg-brand/10 text-brand font-medium':'text-neutral-400 hover:text-white hover:bg-white/5'}`}><I size={20}/>{l}</button>
function SearchBox({go,hist}:{go:(t:string)=>void;hist:string[]}){
  const [t,setT]=useState(''); const [open,setOpen]=useState(false)
  useEffect(()=>{ if(t.trim().length<3)return; const h=setTimeout(()=>go(t.trim()),700); return()=>clearTimeout(h)},[t])
  const sugg=['Punjabi songs','New songs','Hindi songs 2026','Lo-fi music','Gym songs',...ARTISTS].filter(s=>t&&s.toLowerCase().includes(t.toLowerCase())&&s!==t).slice(0,4)
  return <div className="relative flex-1 min-w-0 max-w-xl"><form onSubmit={e=>{e.preventDefault();if(t.trim().length>1)go(t.trim())}} className="flex items-center bg-card rounded-full px-3 md:px-4 h-10 md:h-11 gap-2"><Search size={16} className="shrink-0"/>
    <input value={t} onChange={e=>setT(e.target.value)} onFocus={()=>setOpen(true)} onBlur={()=>setTimeout(()=>setOpen(false),150)} placeholder="Search music, artist" className="bg-transparent outline-none flex-1 text-sm min-w-0"/>
    {t&&<button type="button" aria-label="Clear" onClick={()=>setT('')}><X size={16}/></button>}</form>
    {open&&(sugg.length>0||(!t&&hist.length>0))&&<div className="absolute z-30 mt-1 w-full bg-card rounded-xl p-2 shadow-xl">{(t?sugg:hist.slice(0,6)).map(s=><button key={s} onMouseDown={()=>{setT(s);go(s)}} className="block w-full text-left text-sm px-3 py-2 hover:bg-white/5 rounded">{s}</button>)}</div>}</div>
}
function Results(p:any){
  const [items,setItems]=useState<Song[]>([]); const [tok,setTok]=useState<string|null>(null); const [load,setLoad]=useState(true); const [err,setErr]=useState(''); const [sel,setSel]=useState<string[]>([])
  const run=(t?:string)=>{setLoad(true);setErr('');search(p.source,p.q,t||undefined).then(r=>{setItems(a=>{const seen=new Set(a.map(x=>x.id));return[...a,...r.items.filter((x:Song)=>!seen.has(x.id))]});setTok(r.nextPageToken)}).catch(e=>setErr(e.message)).finally(()=>setLoad(false))}
  useEffect(()=>{run();p.setHist((h:string[])=>[p.q,...h.filter(x=>x!==p.q)].slice(0,10))},[])
  const chosen=items.filter(i=>sel.includes(i.id))
  return <section><h2 className="text-xl font-semibold mb-1">Results for “{p.q}”</h2><div className="flex gap-1 bg-card rounded-full p-1 w-fit mb-2 text-xs">{(['audius','youtube'] as const).map(k=><button key={k} onClick={()=>p.setSource(k)} className={`px-4 py-1.5 rounded-full ${p.source===k?'bg-brand text-black font-medium':'text-neutral-300'}`}>{k==='audius'?'Audio (Audius)':'YouTube video'}</button>)}</div>
    <p className="text-xs text-neutral-400 mb-3">{p.source==='audius'?'Audio-only tracks from independent artists. Powered by Audius. Big film/label hits are mostly not on Audius.':'Live YouTube results — not verified as official releases.'}</p>
    {chosen.length>0&&<div className="sticky top-0 z-10 bg-bg py-2 flex gap-2 items-center text-sm"><span>{chosen.length} selected</span><button className="bg-brand text-black rounded-full px-4 py-1" onClick={()=>{p.createList(chosen);setSel([])}}>Create playlist</button>
      {p.lists.length>0&&<select className="bg-card rounded px-2 py-1" value="" onChange={e=>{p.addTo(e.target.value,chosen);setSel([])}}><option value="">Add to…</option>{p.lists.map((l:Playlist)=><option key={l.id} value={l.id}>{l.name}</option>)}</select>}</div>}
    {err&&<p className="text-red-400 text-sm">{err}</p>}
    <div className="space-y-1">{items.map((s,i)=><Row key={s.id} s={s} {...p} sel={sel.includes(s.id)} toggle={()=>setSel(x=>x.includes(s.id)?x.filter(y=>y!==s.id):[...x,s.id])} onPlay={()=>p.play(items,i)}/>)}
    {load&&Array.from({length:6}).map((_,i)=><div key={i} className="h-16 bg-card rounded animate-pulse"/>)}</div>
    {!load&&!err&&items.length===0&&<p className="text-neutral-400">No results. Try a different search.</p>}
    {!load&&tok&&<button className="mt-4 bg-card rounded-full px-6 py-2 text-sm" onClick={()=>run(tok)}>Load more</button>}</section>
}
function Row({s,fav,toggleFav,sel,toggle,onPlay,lists,addTo,saved,saveOffline}:any){
  return <div className="flex items-center gap-3 bg-card/60 rounded-lg p-2 hover:bg-card">
    {toggle&&<input type="checkbox" aria-label="Select" checked={sel} onChange={toggle} className="accent-green-500"/>}
    <button onClick={onPlay} className="flex items-center gap-3 flex-1 min-w-0 text-left"><img loading="lazy" src={s.thumb} alt="" className="h-12 w-20 rounded object-cover"/>
      <span className="min-w-0"><span className="block truncate text-sm">{s.title}</span><span className="block truncate text-xs text-neutral-400">{s.channel}{s.published&&` • ${new Date(s.published).toLocaleDateString()}`}</span></span></button>
    {s.dl&&saveOffline&&<button aria-label="Save offline" onClick={()=>saveOffline(s)}><Download size={19} className={saved?.has(s.id)?'text-brand':'text-neutral-400'}/></button>}
    <button aria-label="Favourite" onClick={()=>toggleFav(s)}><Heart size={20} className={fav(s)?'fill-brand text-brand':'text-neutral-400'}/></button></div>
}
function List({title,songs,empty,...p}:any){return <section><h2 className="text-xl font-semibold mb-3">{title}</h2>{songs.length===0?<p className="text-neutral-400 text-sm">{empty}</p>:<div className="space-y-1">{songs.map((s:Song,i:number)=><Row key={s.id} s={s} {...p} onPlay={()=>p.play(songs,i)}/>)}</div>}</section>}
const Shelf=({title,sub,more,children}:any)=><section className="mt-6 md:mt-8"><div className="flex justify-between items-center"><h3 className="text-xl font-semibold">{title}</h3>{more&&<button className="text-brand text-sm" onClick={more}>See more</button>}</div>{sub&&<p className="text-xs text-neutral-400 mt-1">{sub}</p>}<div className="flex gap-3 overflow-x-auto no-sb snap-x -mx-4 px-4 md:mx-0 md:px-0 pb-2 mt-3">{children}</div></section>
function HomePage(p:any){
  const h=new Date().getHours(); const greet=h<12?'Good morning':h<18?'Good afternoon':'Good evening'
  const [hits,setHits]=useState<Song[]>([]); const [err,setErr]=useState('')
  useEffect(()=>{setHits([]);setErr('');(p.source==='audius'?audiusTrending():search('youtube','Hindi songs').then(r=>r.items)).then(x=>setHits(x.slice(0,12))).catch(e=>setErr(e.message))},[p.source])
  const chips=['Hindi songs','Punjabi songs','English songs','Trending songs','New songs','Romantic songs','Sad songs','Workout music']
  const quick:Song[]=[...p.recent,...hits].filter((s:Song,i:number,a:Song[])=>a.findIndex(x=>x.id===s.id)===i).slice(0,6)
  const card="w-40 md:w-52 shrink-0 snap-start bg-card rounded-xl p-2 text-left transition hover:bg-white/10"
  return <div className="grid grid-cols-[minmax(0,1fr)] lg:grid-cols-[minmax(0,1fr)_20rem] gap-6">
    <div className="min-w-0">
      <h2 className="text-2xl font-semibold md:hidden mb-3">{greet}</h2>
      <div className="flex gap-2 overflow-x-auto no-sb -mx-4 px-4 md:mx-0 md:px-0 mb-5">{chips.map(c=><button key={c} onClick={()=>p.go('q:'+c)} className="shrink-0 bg-card hover:bg-white/10 rounded-full px-4 py-1.5 text-sm">{c.replace(' songs','').replace(' music','')}</button>)}</div>
      {quick.length>0&&<div className="grid grid-cols-2 gap-2 mb-2 md:hidden">{quick.map((s,i)=><button key={s.id} onClick={()=>p.play(quick,i)} className="flex items-center bg-card rounded-md overflow-hidden text-left h-14"><img src={s.thumb} alt="" className="h-14 w-14 object-cover shrink-0"/><span className="text-xs font-medium line-clamp-2 px-2">{s.title}</span></button>)}</div>}
      <div className="hidden md:block relative overflow-hidden rounded-2xl p-10 bg-gradient-to-br from-[#0b3d3a] via-[#0f6b57] to-[#12a06a] shadow-xl"><div aria-hidden className="absolute right-8 bottom-0 flex items-end gap-3 h-44 opacity-30">{[.5,.9,.65,1,.7,.85].map((v,i)=><i key={i} className="bar block w-4 rounded-t-full bg-white" style={{height:`${v*100}%`,animationDelay:`${i*.2}s`}}/>)}</div><div className="relative"><p className="text-sm opacity-80">{greet}</p>
        <h2 className="text-3xl font-medium mt-2 max-w-md">Music changes the world because it changes people</h2>
        <div className="mt-6 flex gap-2 flex-wrap">{['Punjabi songs','New songs','Romantic songs'].map(t=><button key={t} onClick={()=>p.go('q:'+t)} className="bg-white text-black rounded-full px-5 py-2 text-sm font-medium hover:scale-105 transition-transform">{t}</button>)}</div></div></div>
      <Shelf title="Today’s biggest hits" sub={p.source==='audius'?'Trending audio on Audius — powered by Audius.':'YouTube search results for “Hindi songs” — not a chart.'} more={()=>p.go('q:Hindi songs')}>
        {err?<p className="text-sm text-red-400">{err}</p>:hits.length===0?Array.from({length:4}).map((_,i)=><div key={i} className="w-40 md:w-52 h-44 shrink-0 bg-card rounded-xl animate-pulse"/>):hits.map((s,i)=><button key={s.id} onClick={()=>p.play(hits,i)} className={card}><img src={s.thumb} alt="" loading="lazy" className="rounded-lg aspect-video object-cover w-full"/><p className="text-xs mt-2 line-clamp-2">{s.title}</p><p className="text-[11px] text-neutral-500 truncate">{s.channel}</p></button>)}</Shelf>
      <Shelf title="Your playlists" more={()=>p.go('playlists')}>
        {p.lists.length===0?<p className="text-sm text-neutral-400">Search for songs, tick a few and press “Create playlist”.</p>:p.lists.map((l:Playlist)=><button key={l.id} onClick={()=>p.go('playlists')} className={card}>{l.songs[0]?<img src={l.songs[0].thumb} className="rounded-lg aspect-video object-cover w-full" alt=""/>:<div className="aspect-video bg-white/5 rounded-lg"/>}<p className="text-sm mt-2 truncate">{l.name}</p><p className="text-[11px] text-neutral-500">{l.songs.length} songs</p></button>)}</Shelf></div>
    <div className="min-w-0"><h3 className="text-xl font-semibold mb-3">Search by artist</h3><div className="bg-card rounded-2xl p-2 grid grid-cols-2 lg:grid-cols-1">{ARTISTS.map(a=><button key={a} onClick={()=>p.go('q:'+a)} className="flex items-center gap-3 p-3 hover:bg-white/5 rounded-xl text-left min-w-0"><span className="h-10 w-10 shrink-0 rounded-full bg-gradient-to-br from-emerald-500 to-teal-800 font-semibold flex items-center justify-center">{a[0]}</span><span className="text-sm truncate">{a}</span></button>)}</div>
      <h3 className="text-xl font-semibold mt-6 mb-3">Recently played</h3><div className="bg-card rounded-2xl p-2">{p.recent.length===0?<p className="text-sm text-neutral-400 p-3">Nothing played yet.</p>:p.recent.slice(0,4).map((s:Song,i:number)=><button key={s.id} onClick={()=>p.play(p.recent,i)} className="flex w-full items-center gap-3 p-2 text-left"><img src={s.thumb} className="h-10 w-10 rounded object-cover" alt=""/><span className="text-sm truncate">{s.title}</span></button>)}</div></div></div>
}
function Lists({lists,setLists,play,fav,toggleFav,canShare,setMsg,go}:any){
  const [open,setOpen]=useState<string|null>(null); const L:Playlist|undefined=lists.find((l:Playlist)=>l.id===open)
  const upd=(f:(l:Playlist)=>Playlist)=>setLists((a:Playlist[])=>a.map(l=>l.id===open?f(l):l))
  if(!L)return <section><h2 className="text-xl font-semibold mb-3">Your Library</h2><div className="flex gap-2 mb-4"><button className="bg-card rounded-full px-4 py-1.5 text-sm" onClick={()=>go('favorites')}>Liked songs</button><button className="bg-card rounded-full px-4 py-1.5 text-sm" onClick={()=>go('recent')}>Recently played</button><button className="bg-card rounded-full px-4 py-1.5 text-sm" onClick={()=>go('files')}>Downloads</button></div>{lists.length===0&&<p className="text-sm text-neutral-400">No playlists yet. Search, select songs and press “Create playlist”.</p>}{lists.map((l:Playlist)=><button key={l.id} onClick={()=>setOpen(l.id)} className="flex w-full justify-between bg-card rounded-lg p-3 mb-2"><span>{l.name}</span><span className="text-xs text-neutral-400">{l.songs.length} songs</span></button>)}</section>
  const mv=(i:number,d:number)=>upd(l=>{const s=[...l.songs];const j=i+d;if(j<0||j>=s.length)return l;[s[i],s[j]]=[s[j],s[i]];return{...l,songs:s}})
  return <section><button className="text-sm text-brand mb-2" onClick={()=>setOpen(null)}>← All playlists</button><div className="flex items-center gap-3 mb-3"><h2 className="text-xl font-semibold">{L.name}</h2>
    <button aria-label="Rename" onClick={()=>{const n=prompt('New name',L.name);if(n?.trim())upd(l=>({...l,name:n.trim()}))}}><Pencil size={16}/></button>
    <button className="text-xs bg-card rounded-full px-3 py-1" onClick={()=>{if(!canShare){setMsg('Sign in to share playlists.');return}const pub=L.visibility!=='public';upd(l=>({...l,visibility:pub?'public':'private'}));if(pub){navigator.clipboard?.writeText(`${location.origin}/#/p/${L.id}`);setMsg('Playlist is public. Link copied.')}else setMsg('Playlist is private again.')}}>{L.visibility==='public'?'Public · make private':'Make public & copy link'}</button>
    {L.visibility==='public'&&<button className="text-xs underline" onClick={()=>{navigator.clipboard?.writeText(`${location.origin}/#/p/${L.id}`);setMsg('Link copied.')}}>Copy link</button>}
    <button aria-label="Delete playlist" onClick={()=>{if(confirm('Delete this playlist?')){setLists((a:Playlist[])=>a.filter(l=>l.id!==L.id));setOpen(null)}}}><Trash2 size={16}/></button></div>
    {L.songs.length===0&&<p className="text-sm text-neutral-400">Empty playlist.</p>}
    {L.songs.map((s,i)=><div key={s.id} className="flex items-center gap-1"><div className="flex-1 min-w-0"><Row s={s} fav={fav} toggleFav={toggleFav} onPlay={()=>play(L.songs,i)}/></div>
      <button aria-label="Move up" onClick={()=>mv(i,-1)}><ArrowUp size={16}/></button><button aria-label="Move down" onClick={()=>mv(i,1)}><ArrowDown size={16}/></button>
      <button aria-label="Remove" onClick={()=>upd(l=>({...l,songs:l.songs.filter(x=>x.id!==s.id)}))}><X size={16}/></button></div>)}</section>
}
function Shared({id,play,fav,toggleFav}:any){
  const [L,setL]=useState<Playlist|null|undefined>(undefined)
  useEffect(()=>{cloud.getPublic(id).then(setL).catch(()=>setL(null))},[id])
  if(L===undefined)return <div className="h-16 bg-card rounded animate-pulse"/>
  if(!L)return <p className="text-sm text-neutral-400">This playlist is private or does not exist.</p>
  return <section><h2 className="text-xl font-semibold">{L.name}</h2><p className="text-xs text-neutral-400 mb-3">Shared playlist • {L.songs.length} songs</p><div className="space-y-1">{L.songs.map((s,i)=><Row key={s.id} s={s} fav={fav} toggleFav={toggleFav} onPlay={()=>play(L.songs,i)}/>)}</div></section>
}
function Info({user,uid,clear,onDelete}:{user:string|null;uid:string|null;clear:()=>void;onDelete:()=>void}){
  const [name,setName]=useState(''); const [ok,setOk]=useState('')
  useEffect(()=>{if(uid&&supabase)supabase.from('profiles').select('username').eq('id',uid).maybeSingle().then(({data})=>setName(data?.username||''))},[uid])
  return <section className="max-w-2xl space-y-4 text-sm text-neutral-300"><h2 className="text-xl font-semibold text-white">Settings & Legal</h2><p>Signed in as: {user||'Guest (data stays on this device)'}</p>
  {uid&&<div className="flex gap-2 items-center"><input value={name} maxLength={30} onChange={e=>setName(e.target.value)} className="bg-card rounded-full px-4 py-2 outline-none" placeholder="Display name"/><button className="bg-brand text-black rounded-full px-4 py-2" onClick={async()=>{const {error}=await supabase!.from('profiles').update({username:name.trim()||'User'}).eq('id',uid);setOk(error?error.message:'Saved')}}>Save name</button><span className="text-xs">{ok}</span></div>}
  <div className="flex gap-2 flex-wrap"><button className="bg-card rounded-full px-4 py-2" onClick={clear}>Clear play history & recent searches</button>{uid&&<button className="bg-red-500/20 text-red-300 rounded-full px-4 py-2" onClick={onDelete}>Delete account</button>}</div><p>App version 1.0.0 · Audio tracks powered by <a className="text-brand" href="https://audius.co" target="_blank">Audius</a></p>
  <DbCheck uid={uid}/>
  <h3 className="text-white font-medium">Privacy Policy</h3><p>Guests: playlists, favourites and history stay on your device. Signed-in users: they are stored in your Supabase account together with your display name and email (for login). We keep only YouTube video IDs, titles, channel names and thumbnails. Comments you post are public and show your display name. We never collect YouTube credentials. You can delete your account and all its data above. This app uses YouTube API Services: <a className="text-brand" href="https://www.youtube.com/t/terms" target="_blank">YouTube Terms of Service</a> · <a className="text-brand" href="https://policies.google.com/privacy" target="_blank">Google Privacy Policy</a>.</p>
  <h3 className="text-white font-medium">Terms of Service</h3><p>Playback happens only through the official YouTube player. Content belongs to its owners. Be respectful in comments; abusive comments may be removed. Using the service means you agree to the YouTube Terms of Service. The service is provided as-is.</p></section>}
function DbCheck({uid}:{uid:string|null}){
  const [res,setRes]=useState<[string,string][]|null>(null); const [busy,setBusy]=useState(false)
  const run=async()=>{ setBusy(true); const out:[string,string][]=[]
    if(!supabase){out.push(['Supabase keys','✗ missing in this build'])}
    else{
      out.push(['Supabase keys','✓ found'])
      for(const t of ['profiles','playlists','playlist_songs','favorites','recently_played','user_settings','comments']){
        const {error}=await supabase.from(t).select('*',{head:true,count:'exact'}); out.push([t,error?'✗ '+error.message:'✓ ok']) }
      if(uid){const {data}=await supabase.from('profiles').select('username').eq('id',uid).maybeSingle(); out.push(['your profile',data?'✓ '+data.username:'✗ missing — run the SQL, then log out and in'])}
      else out.push(['your profile','(sign in to check)'])
    }
    setRes(out); setBusy(false) }
  return <div className="bg-card rounded-xl p-4 space-y-2"><p className="text-white font-medium">Cloud / database check</p>
    <button disabled={busy} onClick={run} className="bg-brand text-black rounded-full px-5 py-2 disabled:opacity-50">{busy?'Checking…':'Check database'}</button>
    {res&&<ul className="text-xs space-y-1">{res.map(([k,v])=><li key={k} className={v.startsWith('✗')?'text-red-300':'text-neutral-300'}>{k}: {v}</li>)}</ul>}</div>}
function AuthModal({close}:{close:()=>void}){
  const [mode,setMode]=useState<'in'|'up'>('in'); const [e,setE]=useState(''); const [pw,setPw]=useState(''); const [show,setShow]=useState(false); const [m,setM]=useState(''); const [ok,setOk]=useState(false); const [busy,setBusy]=useState(false)
  if(!supabase)return <Modal close={close}><div className="text-sm space-y-2"><p className="font-medium">Supabase keys are missing in this build.</p><p>VITE_SUPABASE_URL: {envStatus.url?'✓ found':'✗ missing'}</p><p>VITE_SUPABASE_ANON_KEY: {envStatus.key?'✓ found':'✗ missing'}</p><p className="text-xs text-neutral-400">Add them in Netlify with exactly these names, then Deploys → Trigger deploy → Clear cache and deploy site. Variables only apply to builds made after they are added.</p></div></Modal>
  const up=mode==='up'
  const submit=async(ev?:any)=>{ev?.preventDefault(); if(busy)return
    if(!e.includes('@')){setOk(false);setM('Enter a valid email.');return}
    if(pw.length<6){setOk(false);setM('Password must be at least 6 characters.');return}
    setBusy(true);setM('')
    const r=up?await supabase!.auth.signUp({email:e.trim(),password:pw}):await supabase!.auth.signInWithPassword({email:e.trim(),password:pw})
    setBusy(false)
    if(r.error){setOk(false);setM(r.error.message);return}
    if(up&&!r.data.session){setOk(true);setM('Account created! Check your email to confirm, then log in.');return}
    close()}
  const inp="w-full bg-bg border border-white/10 focus:border-brand rounded-xl pl-10 pr-3 h-12 text-sm outline-none transition-colors"
  return <Modal close={close}>
    <button onClick={close} aria-label="Close" className="absolute top-3 right-3 p-2 rounded-full hover:bg-white/10"><X size={18}/></button>
    <div className="flex flex-col items-center text-center mb-5"><Logo size={52}/><h2 className="text-2xl font-bold mt-3">{up?'Create your account':'Welcome back'}</h2><p className="text-sm text-neutral-400 mt-1">{up?'Sync playlists & favourites on all devices':'Log in to sync your music everywhere'}</p></div>
    <div className="grid grid-cols-2 bg-bg rounded-full p-1 mb-4 text-sm font-medium">{(['in','up'] as const).map(k=><button key={k} type="button" onClick={()=>{setMode(k);setM('')}} className={`rounded-full py-2 transition-colors ${mode===k?'bg-brand text-black':'text-neutral-300'}`}>{k==='in'?'Log in':'Sign up'}</button>)}</div>
    <form onSubmit={submit} className="space-y-3">
      <div className="relative"><Mail size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-500"/><input type="email" autoComplete="email" className={inp} placeholder="Email" value={e} onChange={x=>setE(x.target.value)}/></div>
      <div className="relative"><Lock size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-neutral-500"/><input type={show?'text':'password'} autoComplete={up?'new-password':'current-password'} className={inp+' pr-11'} placeholder="Password" value={pw} onChange={x=>setPw(x.target.value)}/><button type="button" aria-label="Show password" onClick={()=>setShow(!show)} className="absolute right-3 top-1/2 -translate-y-1/2 text-neutral-400">{show?<EyeOff size={18}/>:<Eye size={18}/>}</button></div>
      {m&&<p className={`text-xs rounded-lg px-3 py-2 ${ok?'bg-brand/15 text-brand':'bg-red-500/10 text-red-300'}`}>{m}</p>}
      <button type="submit" disabled={busy} className="w-full bg-brand text-black font-semibold rounded-full h-12 disabled:opacity-60 hover:brightness-110 transition">{busy?'Please wait…':up?'Sign up':'Log in'}</button>
    </form>
    {!up&&<button type="button" className="text-xs text-neutral-400 hover:text-white underline block mx-auto mt-3" onClick={async()=>{if(!e.includes('@')){setOk(false);setM('Enter your email above first.');return}const r=await supabase!.auth.resetPasswordForEmail(e,{redirectTo:location.origin});setOk(!r.error);setM(r.error?r.error.message:'Password reset link sent to your email.')}}>Forgot password?</button>}
    <div className="flex items-center gap-3 my-4 text-xs text-neutral-500"><span className="flex-1 h-px bg-white/10"/>or<span className="flex-1 h-px bg-white/10"/></div>
    <button type="button" className="w-full flex items-center justify-center gap-2 border border-white/20 hover:bg-white/5 rounded-full h-12 text-sm font-medium transition-colors" onClick={()=>supabase!.auth.signInWithOAuth({provider:'google',options:{redirectTo:location.origin}})}><svg width="18" height="18" viewBox="0 0 48 48"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.8 2.4 30.3 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.5 5.8c4.4-4.1 7.1-10.1 7.1-17.5z"/><path fill="#FBBC05" d="M10.5 28.7c-.5-1.4-.8-3-.8-4.7s.3-3.2.8-4.7l-7.9-6.1C.9 16.5 0 20.1 0 24s.9 7.5 2.6 10.8l7.9-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.5-5.8c-2.1 1.4-4.8 2.3-8.4 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z"/></svg>Continue with Google</button>
  </Modal>
}
const Modal=({children,close}:any)=><div className="fixed inset-0 z-50 bg-black/70 backdrop-blur-sm flex items-end sm:items-center justify-center sm:p-4" onClick={close}><div className="relative bg-card rounded-t-3xl sm:rounded-2xl p-6 pb-8 sm:pb-6 w-full max-w-sm max-h-[95vh] overflow-y-auto" onClick={e=>e.stopPropagation()}>{children}</div></div>
