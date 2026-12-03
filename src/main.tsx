import React from 'react'
import {createRoot} from 'react-dom/client'
import App from './App'
import './index.css'
class Boundary extends React.Component<{children:React.ReactNode},{err:boolean}>{
  state={err:false}
  static getDerivedStateFromError(){return {err:true}}
  render(){return this.state.err
    ? <div className="h-[100dvh] flex flex-col items-center justify-center gap-4 text-center p-6"><p className="text-lg font-semibold">Something went wrong</p><button className="bg-brand text-black rounded-full px-6 py-2 text-sm" onClick={()=>location.reload()}>Reload</button></div>
    : this.props.children}
}
if('serviceWorker' in navigator&&import.meta.env.PROD){const reg=()=>navigator.serviceWorker.register('/sw.js').catch(()=>{});document.readyState==='complete'?reg():addEventListener('load',reg)}
createRoot(document.getElementById('root')!).render(<React.StrictMode><Boundary><App/></Boundary></React.StrictMode>)
