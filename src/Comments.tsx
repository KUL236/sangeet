import {useCallback,useEffect,useState} from 'react'
import {X,Trash2,Send} from 'lucide-react'
import {supabase,Song} from './lib'
const hint=(m:string)=>/schema cache|does not exist|relation/i.test(m)?'Database tables are missing. Run supabase/setup_all.sql in the Supabase SQL Editor.':/foreign key/i.test(m)?'Your profile row is missing. Run supabase/setup_all.sql, then sign out and sign in again.':m
export default function Comments({song,uid,close,signIn}:{song:Song;uid:string|null;close:()=>void;signIn:()=>void}){
  const [items,setItems]=useState<any[]>([]); const [t,setT]=useState(''); const [err,setErr]=useState('')
  const load=useCallback(async()=>{
    if(!supabase)return
    const {data,error}=await supabase.from('comments').select('id,body,created_at,user_id,profiles(username)').eq('video_id',song.id).order('created_at',{ascending:false}).limit(100)
    error?setErr(hint(error.message)):setItems(data as any[])
  },[song.id])
  useEffect(()=>{ load(); if(!supabase)return
    const ch=supabase.channel('c-'+song.id).on('postgres_changes',{event:'*',schema:'public',table:'comments',filter:`video_id=eq.${song.id}`},load).subscribe()
    return()=>{supabase!.removeChannel(ch)} },[song.id])
  const post=async()=>{ const b=t.trim(); if(!b||!uid||!supabase)return; setErr('')
    const {error}=await supabase.from('comments').insert({video_id:song.id,user_id:uid,body:b.slice(0,500)}); if(error)setErr(hint(error.message)); else{setT('');load()} }
  return <aside className="fixed z-40 right-0 top-0 h-[48dvh] sm:h-auto sm:bottom-[22rem] w-full sm:w-96 bg-side border-l border-b border-white/10 flex flex-col shadow-2xl">
    <div className="flex items-center justify-between p-4 border-b border-white/5"><div className="min-w-0"><p className="font-semibold">Comments</p><p className="text-xs text-neutral-400 truncate">{song.title}</p></div><button aria-label="Close comments" onClick={close}><X/></button></div>
    <div className="flex-1 overflow-y-auto scroll p-4 space-y-4">
      {!supabase&&<p className="text-sm text-neutral-400">Comments need Supabase to be configured.</p>}
      {err&&<p className="text-xs text-red-400">{err}</p>}
      {supabase&&items.length===0&&!err&&<p className="text-sm text-neutral-400">No comments yet. Be the first.</p>}
      {items.map(c=><div key={c.id} className="flex gap-3"><span className="h-8 w-8 shrink-0 rounded-full bg-gradient-to-br from-emerald-500 to-teal-800 flex items-center justify-center text-sm font-semibold">{(c.profiles?.username||'U')[0].toUpperCase()}</span>
        <div className="min-w-0 flex-1"><p className="text-xs text-neutral-400">{c.profiles?.username||'User'} • {new Date(c.created_at).toLocaleString()}</p><p className="text-sm break-words">{c.body}</p></div>
        {c.user_id===uid&&<button aria-label="Delete comment" onClick={async()=>{await supabase!.from('comments').delete().eq('id',c.id);load()}}><Trash2 size={14} className="text-neutral-500"/></button>}</div>)}</div>
    <div className="p-3 border-t border-white/5">{uid?<form onSubmit={e=>{e.preventDefault();post()}} className="flex gap-2"><input maxLength={500} value={t} onChange={e=>setT(e.target.value)} placeholder="Add a comment" className="flex-1 min-w-0 bg-card rounded-full px-4 py-2 text-sm outline-none"/><button aria-label="Send" className="bg-brand text-black rounded-full h-9 w-9 flex items-center justify-center"><Send size={16}/></button></form>
      :<button onClick={signIn} className="w-full bg-card rounded-full py-2 text-sm">Sign in to comment</button>}</div></aside>
}
