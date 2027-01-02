import {FormEvent} from 'react'
import {db,Data} from './db'
export function scorers(d:Data,m:any,side:'home'|'away'){
 return d.goals.filter(g=>g.match_id===m.id).sort((a,b)=>(a.minute??999)-(b.minute??999)).flatMap(g=>{
  const p=d.players.find(p=>p.id===g.player_id)
  const club=g.own?(p?.club_id===m.home_id?m.away_id:m.home_id):p?.club_id
  return p&&club===m[side+'_id']?[{id:g.id,text:`⚽ ${p.name}${g.minute!=null?` ${g.minute}'`:''}${g.own?' (contra)':''}${g.assist_id?` (assist. ${d.players.find(x=>x.id===g.assist_id)?.name})`:''}`}]:[]
 })
}
export function GoalEditor({d,m,done}:{d:Data;m:any;done:(e:any)=>void}){
 async function add(e:FormEvent){
  e.preventDefault()
  const el=e.target as HTMLFormElement,f=new FormData(el),min=f.get('minute')
  const {error}=await db.from('goals').insert({match_id:m.id,player_id:+f.get('player')!,own:f.has('own'),assist_id:f.has('own')||!f.get('assist')?null:+f.get('assist')!,minute:min===''?null:+min!})
  if(!error)el.reset()
  done(error)
 }
 return <details className="gols"><summary>Quem fez os gols</summary>
  {(['home','away'] as const).flatMap(s=>scorers(d,m,s)).map(g=><p key={g.id} className="card">{g.text}<button onClick={async()=>done((await db.from('goals').delete().eq('id',g.id)).error)}>Remover</button></p>)}
  <form onSubmit={add}><label>Jogador<select name="player" required><option value="">Selecione</option>{[m.home_id,m.away_id].map(id=><optgroup key={id} label={d.clubs.find(c=>c.id===id)?.name}>{d.players.filter(p=>p.club_id===id).map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</optgroup>)}</select></label>
   <label>Assistência (opcional)<select name="assist"><option value="">Nenhuma</option>{d.players.filter(p=>p.club_id===m.home_id||p.club_id===m.away_id).map(p=><option key={p.id} value={p.id}>{p.name}</option>)}</select></label>
   <label>Minuto (opcional)<input name="minute" type="number" min="0"/></label><label><span>Gol contra</span><input name="own" type="checkbox"/></label><button>Adicionar gol</button></form></details>
}
const isGK=(p:any)=>/\b(GK|GOL)\b/i.test(p.position??'')
export function Squad({d,club}:{d:Data;club:number}){
 const list=d.players.filter(p=>p.club_id===club).sort((a,b)=>(a.number??999)-(b.number??999))
 const total=(id:number)=>d.goals.filter(g=>g.player_id===id&&!g.own).length
 const top=Math.max(0,...list.map(p=>total(p.id)))
 return <><h2>Elenco</h2>{list.length?[list.filter(p=>!isGK(p)),list.filter(isGK)].filter(x=>x.length).map((grupo,gi)=><div key={gi} className="elenco">{isGK(grupo[0])&&<h3 className="gk-titulo">Goleiros</h3>}<div className="clubs">{grupo.map(p=>{const h=d.highlights.find(h=>h.player_id===p.id),role=d.roles.find(r=>r.id===h?.role_id);const n=d.goals.filter(g=>g.player_id===p.id&&!g.own).length;return <a href={'#/jogador/'+p.id} key={p.id} style={role&&{'--c':role.color} as any} className={role?'jogador destaque':top>0&&n===top?'jogador artilheiro':'jogador'}>{p.photo_url?<img src={p.photo_url} alt=""/>:<span>{p.name.slice(0,2).toUpperCase()}</span>}<b>{p.number!=null&&p.number+'. '}{p.name}</b>{role&&<em>{role.name}</em>}<small>{p.position}</small><small>{n} {n===1?'gol':'gols'}</small></a>})}</div></div>):<p className="empty">Nenhum jogador cadastrado ainda.</p>}</>
}
