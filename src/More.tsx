import {useEffect,useRef,useState,ReactNode} from 'react'
import type {Data} from './db'
const clubOf=(d:Data,id:number)=>d.clubs.find(c=>c.id===id)
export function Player({d,id}:{d:Data;id:number}){
 const p=d.players.find(p=>p.id===id)
 if(!p)return <p className="empty">Jogador não encontrado.</p>
 const c=clubOf(d,p.club_id),role=d.roles.find(r=>r.id===d.highlights.find(h=>h.player_id===id)?.role_id)
 const stats:[string,number][]=[['Gols',d.goals.filter(g=>g.player_id===id&&!g.own).length],['Assistências',d.goals.filter(g=>g.assist_id===id).length],['Craque do jogo',d.matches.filter(m=>m.motm_id===id).length],['Amarelos',d.cards.filter(x=>x.player_id===id&&x.color==='amarelo').length],['Vermelhos',d.cards.filter(x=>x.player_id===id&&x.color==='vermelho').length]]
 const titles=d.competitions.filter(k=>d.player_titles.some(t=>t.player_id===id&&t.competition_id===k.id))
 return <><div className={role?'jogador destaque':'jogador'} style={role&&{'--c':role.color} as any}>{p.photo_url?<img src={p.photo_url} alt=""/>:<span>{p.name.slice(0,2).toUpperCase()}</span>}<h1>{p.name}</h1>{role&&<em>{role.name}</em>}<p>{p.position}{p.number!=null&&`, camisa ${p.number}`}</p><a className="tag" href={'#/clube/'+p.club_id}>{c?.name}</a></div>
  <div className="stats">{stats.map(([l,n])=><div key={l}><b>{n}</b><small>{l}</small></div>)}</div>
  <h2>Títulos conquistados pelo jogador</h2>{titles.length?titles.map(k=><p key={k.id} className="card">🏆 {k.name}, temporada {k.season}</p>):<p className="empty">Nenhum título ainda.</p>}</>
}
const norm=(s:string)=>s.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase()
export function Search({d}:{d:Data}){
 const [q,set]=useState(''),t=norm(q.trim())
 const found=t?[...d.clubs.filter(c=>norm(c.name+' '+c.acronym).includes(t)).map(c=>({to:'clube/'+c.id,img:c.crest_url,name:c.name,sub:'Clube'})),...d.players.filter(p=>norm(p.name).includes(t)).map(p=>({to:'jogador/'+p.id,img:p.photo_url,name:p.name,sub:clubOf(d,p.club_id)?.name}))]:[]
 return <><h1>Buscar</h1><input autoFocus value={q} onChange={e=>set(e.target.value)} placeholder="Nome do clube ou jogador" aria-label="Buscar"/>
  {found.slice(0,30).map(r=><a key={r.to} className="card" href={'#/'+r.to}>{r.img&&<img className="crest" src={r.img} alt=""/>}<b>{r.name}</b><small>{r.sub}</small></a>)}{t&&!found.length&&<p className="empty">Nada encontrado.</p>}</>
}
export function Countdown({d}:{d:Data}){
 const [now,set]=useState(Date.now())
 useEffect(()=>{const t=setInterval(()=>set(Date.now()),1000);return()=>clearInterval(t)},[])
 const m=d.matches.filter(m=>m.status==='agendada'&&m.kickoff&&+new Date(m.kickoff)>now).sort((a,b)=>+new Date(a.kickoff!)-+new Date(b.kickoff!))[0]
 if(!m)return null
 const s=Math.floor((+new Date(m.kickoff!)-now)/1000)
 return <div className="contagem"><small>Próximo jogo</small><b>{clubOf(d,m.home_id)?.name} x {clubOf(d,m.away_id)?.name}</b><div className="stats">{([['dias',s/86400],['horas',s/3600%24],['min',s/60%60],['seg',s%60]] as const).map(([l,v])=><div key={l}><b>{String(Math.floor(v)).padStart(2,'0')}</b><small>{l}</small></div>)}</div></div>
}
export function GoalFlash({d}:{d?:Data}){
 const prev=useRef(new Map<number,[number,number,string]>()),[goal,set]=useState<{club:any;score:string;key:number}>()
 useEffect(()=>{d?.matches.forEach(m=>{
  const old=prev.current.get(m.id),now:[number,number,string]=[m.home_goals??0,m.away_goals??0,m.status]
  prev.current.set(m.id,now)
  if(!old||(old[2]!=='em andamento'&&m.status!=='em andamento'))return
  const side=now[0]>old[0]?m.home_id:now[1]>old[1]?m.away_id:0
  if(side)set({club:clubOf(d,side),score:`${now[0]} x ${now[1]}`,key:Date.now()})
 })},[d?.matches])
 useEffect(()=>{if(!goal)return;const t=setTimeout(()=>set(undefined),4000);return()=>clearTimeout(t)},[goal])
 return goal?<div key={goal.key} className="gol" role="status" onClick={()=>set(undefined)}><b>GOOOL!</b>{goal.club?.crest_url&&<img src={goal.club.crest_url} alt=""/>}<span>{goal.club?.name}</span><span>{goal.score}</span></div>:null
}
// usa a cor mais forte do escudo como destaque da página do clube
export function Themed({src,children}:{src?:string;children:ReactNode}){
 const [color,set]=useState<string>()
 useEffect(()=>{set(undefined);if(!src)return
  const img=new Image();img.crossOrigin='anonymous'
  img.onload=()=>{try{const x=document.createElement('canvas').getContext('2d')!;x.drawImage(img,0,0,32,32);const px=x.getImageData(0,0,32,32).data,t=new Map<string,number>()
   for(let i=0;i<px.length;i+=4){const [r,g,b,a]=px.slice(i,i+4),sat=Math.max(r,g,b)-Math.min(r,g,b);if(a<200||sat<60)continue;const k=[r,g,b].map(v=>v>>5).join();t.set(k,(t.get(k)??0)+sat)}
   const best=[...t].sort((a,b)=>b[1]-a[1])[0];if(best)set(`rgb(${best[0].split(',').map(v=>+v*32+16).join()})`)}catch{/* mantém o azul */}}
  img.src=src},[src])
 return <div className="tema" style={color?{'--blue':color,'--sky':`color-mix(in srgb,${color},#fff 55%)`} as any:undefined}>{children}</div>
}
