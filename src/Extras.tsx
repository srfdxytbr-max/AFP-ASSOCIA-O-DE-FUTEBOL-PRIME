import {useState,FormEvent} from 'react'
import {db,Data} from './db'
// Suspensão: 1 vermelho ou 3 amarelos no mesmo campeonato = fora do próximo jogo
export function suspended(d:Data,comp:number){
 return d.players.filter(p=>{
  let out=false,yellow=0
  const ms=d.matches.filter(m=>m.competition_id===comp&&m.status==='finalizada'&&(m.home_id===p.club_id||m.away_id===p.club_id)).sort((a,b)=>(a.kickoff??'').localeCompare(b.kickoff??'')||a.round-b.round)
  for(const m of ms){
   out=false
   for(const c of d.cards.filter(c=>c.match_id===m.id&&c.player_id===p.id)){if(c.color==='vermelho')out=true;else if(++yellow===3){out=true;yellow=0}}
  }
  return out
 })
}
const club=(d:Data,id:number)=>d.clubs.find(c=>c.id===id)?.name
export function Stats({d}:{d:Data}){
 const [sel,set]=useState(0)
 const comps=d.competitions.filter(c=>c.name!=='Amistosos'),id=sel||comps[0]?.id
 const games=new Set(d.matches.filter(m=>m.competition_id===id).map(m=>m.id))
 const goals=d.goals.filter(g=>games.has(g.match_id)),cards=d.cards.filter(c=>games.has(c.match_id))
 const rank=(ids:number[])=>{const t=new Map<number,number>();ids.forEach(i=>i&&t.set(i,(t.get(i)??0)+1));return [...t].sort((a,b)=>b[1]-a[1]).slice(0,10)}
 const list=(title:string,ids:number[])=>{const r=rank(ids);return <section className="panel"><h2>{title}</h2>{r.length?r.map(([pid,n],i)=>{const p=d.players.find(p=>p.id===pid);return <p key={pid} className="rank"><b>{i+1}</b>{p?.photo_url&&<img src={p.photo_url} alt=""/>}<span>{p?.name}<small>{club(d,p?.club_id)}</small></span><strong>{n}</strong></p>}):<p className="empty">Sem registros.</p>}</section>}
 if(!id)return <p className="empty">Nenhum campeonato cadastrado.</p>
 const out=suspended(d,id)
 return <><h1>Estatísticas</h1><label>Campeonato<select value={id} onChange={e=>set(+e.target.value)}>{comps.map(c=><option key={c.id} value={c.id}>{c.name} {c.season}</option>)}</select></label>
  <div className="cols">{list('Artilharia',goals.filter(g=>!g.own).map(g=>g.player_id))}{list('Assistências',goals.map(g=>g.assist_id))}{list('Cartões amarelos',cards.filter(c=>c.color==='amarelo').map(c=>c.player_id))}{list('Cartões vermelhos',cards.filter(c=>c.color==='vermelho').map(c=>c.player_id))}</div>
  <h2>Suspensos para o próximo jogo</h2>{out.length?out.map(p=><p key={p.id} className="card">{p.name} ({club(d,p.club_id)})</p>):<p className="empty">Ninguém suspenso.</p>}</>
}
export function Trophies({d,only}:{d:Data;only?:number}){
 const list=d.competitions.filter(c=>c.champion_id&&c.name!=='Amistosos'&&(!only||c.champion_id===only)).sort((a,b)=>b.season.localeCompare(a.season,undefined,{numeric:true}))
 return <>{only?<h2>Títulos</h2>:<h1>Sala de troféus</h1>}{list.length?<div className="clubs">{list.map(c=><a key={c.id} className="trofeu" href={'#/clube/'+c.champion_id}><span>🏆</span><b>{c.name}</b><small>Temporada {c.season}</small>{!only&&<b>{club(d,c.champion_id)}</b>}</a>)}</div>:<p className="empty">Nenhum título ainda.</p>}</>
}
export function MatchExtras({d,m,done}:{d:Data;m:any;done:(e:any)=>void}){
 const players=(cur:string)=><><option value="">{cur}</option>{[m.home_id,m.away_id].map(id=><optgroup key={id} label={club(d,id)}>{d.players.filter(p=>p.club_id===id).map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</optgroup>)}</>
 async function card(e:FormEvent){
  e.preventDefault();const el=e.target as HTMLFormElement,f=new FormData(el),min=f.get('minute')
  const {error}=await db.from('cards').insert({match_id:m.id,player_id:+f.get('player')!,color:f.get('color'),minute:min?+min:null})
  if(!error)el.reset()
  done(error)
 }
 const out=suspended(d,m.competition_id).filter(p=>p.club_id===m.home_id||p.club_id===m.away_id)
 return <details className="gols"><summary>Craque do jogo e cartões</summary>
  {m.status!=='finalizada'&&out.length>0&&<p role="alert">Suspensos: {out.map(p=>p.name).join(', ')}</p>}
  <label>Craque do jogo<select value={m.motm_id??''} onChange={async e=>done((await db.from('matches').update({motm_id:e.target.value?+e.target.value:null,status:m.status}).eq('id',m.id)).error)}>{players('Ninguém')}</select></label>
  {d.cards.filter(c=>c.match_id===m.id).map(c=><p key={c.id} className="card">{c.color}: {d.players.find(p=>p.id===c.player_id)?.name} {c.minute!=null&&c.minute+"'"}<button onClick={async()=>done((await db.from('cards').delete().eq('id',c.id)).error)}>Remover</button></p>)}
  <form onSubmit={card}><label>Jogador<select name="player" required>{players('Selecione')}</select></label><label>Cartão<select name="color"><option value="amarelo">Amarelo</option><option value="vermelho">Vermelho</option></select></label><label>Minuto (opcional)<input name="minute" type="number" min="0"/></label><button>Dar cartão</button></form></details>
}
