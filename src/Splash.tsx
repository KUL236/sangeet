import {useEffect,useState} from 'react'
import Logo from './Logo'
export default function Splash(){
  const [out,setOut]=useState(false); const [gone,setGone]=useState(false)
  const skip=()=>{setOut(true);setTimeout(()=>setGone(true),800)}
  useEffect(()=>{const a=setTimeout(()=>setOut(true),2600),b=setTimeout(()=>setGone(true),3400);return()=>{clearTimeout(a);clearTimeout(b)}},[])
  if(gone)return null
  return <div onClick={skip} role="presentation" className={`sp ${out?'sp-out':''}`}>
    <div className="sp-glow"/>
    <div className="sp-logo"><Logo size={92} animate/></div>
    <h1 className="sp-title" aria-label="Spotify from Meesho">{'Spotify'.split('').map((c,i)=><span key={i} style={{animationDelay:`${.55+i*.06}s`}}>{c}</span>)}</h1>
    <p className="sp-sub">from Meesho</p>
    <div className="sp-line"><i/></div>
    <p className="sp-hint">Tap to skip</p>
  </div>
}
