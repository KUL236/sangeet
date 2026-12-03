import {supabase,Song,Playlist,audiusSrc} from './lib'
const sb=supabase!
const row=(s:Song)=>({video_id:s.id,title:s.title,artist:s.channel,thumbnail_url:s.thumb})
const song=(r:any):Song=>({id:r.video_id,title:r.title||'',channel:r.artist||'',thumb:r.thumbnail_url||'',src:String(r.video_id).startsWith('au_')?audiusSrc(String(r.video_id).slice(3)):undefined})
const ok=(e:any)=>{if(e)throw new Error(e.message)}
const toList=(p:any):Playlist=>({id:p.id,name:p.name,description:p.description||'',visibility:p.visibility,songs:(p.playlist_songs||[]).sort((a:any,b:any)=>a.position-b.position).map(song)})
export async function pull(uid:string){
  const [f,r,p]=await Promise.all([
    sb.from('favorites').select('*').eq('user_id',uid).order('created_at',{ascending:false}),
    sb.from('recently_played').select('*').eq('user_id',uid).order('played_at',{ascending:false}).limit(50),
    sb.from('playlists').select('*, playlist_songs(*)').eq('user_id',uid).order('created_at')])
  ok(f.error);ok(r.error);ok(p.error)
  return {fav:f.data!.map(song),recent:r.data!.map(x=>({...song(x),at:x.played_at as string})),lists:p.data!.map(toList)}
}
export async function saveList(uid:string,l:Playlist){
  ok((await sb.from('playlists').upsert({id:l.id,user_id:uid,name:l.name,description:l.description||'',visibility:l.visibility})).error)
  ok((await sb.from('playlist_songs').delete().eq('playlist_id',l.id)).error)
  const seen=new Set<string>(); const rows=l.songs.filter(s=>!seen.has(s.id)&&seen.add(s.id)).map((s,i)=>({playlist_id:l.id,position:i,...row(s)}))
  if(rows.length)ok((await sb.from('playlist_songs').insert(rows)).error)
}
export const delList=async(id:string)=>ok((await sb.from('playlists').delete().eq('id',id)).error)
export const addFav=async(uid:string,s:Song)=>ok((await sb.from('favorites').upsert({user_id:uid,...row(s)},{onConflict:'user_id,video_id'})).error)
export const delFav=async(uid:string,id:string)=>ok((await sb.from('favorites').delete().eq('user_id',uid).eq('video_id',id)).error)
export const addRecent=async(uid:string,s:Song,at:string)=>ok((await sb.from('recently_played').insert({user_id:uid,played_at:at,...row(s)})).error)
export const clearRecent=async(uid:string)=>ok((await sb.from('recently_played').delete().eq('user_id',uid)).error)
export async function getPublic(id:string):Promise<Playlist|null>{
  if(!supabase)return null
  const {data}=await supabase.from('playlists').select('*, playlist_songs(*)').eq('id',id).eq('visibility','public').maybeSingle()
  return data?toList(data):null
}
