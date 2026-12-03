import {useId} from 'react'
// Sangeet mark: happy face wearing headphones on a green tile. Readable even at 24px.
export default function Logo({size=36}:{size?:number;animate?:boolean}){
  const id=useId().replace(/:/g,'')
  return <svg aria-hidden width={size} height={size} viewBox="0 0 100 100" className="shrink-0 drop-shadow-[0_0_12px_rgba(30,215,96,.4)]">
    <defs><linearGradient id={id} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#3dff8b"/><stop offset="1" stopColor="#0c9a47"/></linearGradient></defs>
    <rect width="100" height="100" rx="26" fill={`url(#${id})`}/>
    <path d="M21 58C21 26 79 26 79 58" fill="none" stroke="#03200e" strokeWidth="7" strokeLinecap="round"/>
    <rect x="12" y="52" width="15" height="28" rx="7.5" fill="#03200e"/><rect x="73" y="52" width="15" height="28" rx="7.5" fill="#03200e"/>
    <circle cx="50" cy="61" r="19" fill="none" stroke="#03200e" strokeWidth="6"/>
    <circle cx="43" cy="56" r="3.4" fill="#03200e"/><circle cx="57" cy="56" r="3.4" fill="#03200e"/>
    <path d="M41 66Q50 75 59 66" fill="none" stroke="#03200e" strokeWidth="5" strokeLinecap="round"/>
  </svg>
}
