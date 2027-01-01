import {useState,FormEvent} from 'react'
import {db,Data} from './db'
import {GoalEditor} from './Goals'
import {MatchExtras} from './Extras'
type P={d:Data;done:(e:any)=>void}
const local=(v?:string|null)=>v?new Date(+new Date(v)-new Date(v).getTimezoneOffset()*6e4).toISOString().slice(0,16):''
function Pick({d,value,set}:{d:Data;value:number;set:(v:number)=>void}){
 return <label>Campeonato<select value={value} onChange={e=>set(+e.target.value)}>{d.competitions.map(c=><option key={c.id} value={c.id}>{c.name} {c.season}</option>)}</select></label>
}
export function Placar({d,done}:P){
 const [sel,set]=useState(0),id=sel||d.competitions[0]?.id
 const name=(x:number)=>d.clubs.find(c=>c.id===x)?.name
 const list=d.matches.filter(m=>m.competition_id===id).sort((a,b)=>+(a.status==='finalizada')-+(b.status==='finalizada')||a.round-b.round)
 async function save(e:FormEvent,m:any){
  e.preventDefault()
  const status=((e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement).value
  const f=new FormData(e.target as HTMLFormElement),date=f.get('kickoff') as string;f.delete('kickoff')
  let row:any={status}
  if(status==='agendar')row={kickoff:date?new Date(date).toISOString():null}
  else f.forEach((v,k)=>row[k]=v===''?null:+v)
  done((await db.from('matches').update(row).eq('id',m.id)).error)
 }
 const game=(m:any)=><div key={m.id}><form key={[m.id,m.home_goals,m.away_goals,m.status,m.kickoff].join()} className="score" onSubmit={e=>save(e,m)}>
   <small>{m.slot!=null?'Fase':'Rodada'} {m.round}, {m.status}</small>
   {(['home','away'] as const).map(s=><label key={s}>{name(m[s+'_id'])}<input name={s+'_goals'} type="number" min="0" required defaultValue={m[s+'_goals']??''}/></label>)}
   {m.slot!=null&&(['home','away'] as const).map(s=><label key={'p'+s}>Pênaltis {name(m[s+'_id'])} (se empatar)<input name={'pen_'+s} type="number" min="0" defaultValue={m['pen_'+s]??''}/></label>)}
   {m.status==='agendada'&&<><label>Data e hora<input className="quando" name="kickoff" type="datetime-local" defaultValue={local(m.kickoff)}/></label><div><button value="agendar" formNoValidate>Agendar</button></div></>}
   <div><button value="finalizada">Encerrar jogo</button> <button value="em andamento">Salvar ao vivo</button></div></form><GoalEditor d={d} m={m} done={done}/><MatchExtras d={d} m={m} done={done}/></div>
 if(!id)return <p className="empty">Cadastre um campeonato primeiro.</p>
 return <><Pick d={d} value={id} set={set}/>{!list.length&&<p className="empty">Nenhuma partida. Crie na aba Partidas.</p>}
  {!!list.length&&list.every(m=>m.status==='finalizada')&&<p className="empty">Todos os jogos foram encerrados.</p>}
  {list.filter(m=>m.status!=='finalizada').map(game)}
  {list.some(m=>m.status==='finalizada')&&<details><summary>Jogos encerrados (corrigir placar)</summary>{list.filter(m=>m.status==='finalizada').map(game)}</details>}</>
}
export function Participantes({d,done}:P){
 const leagues=d.competitions.filter(c=>c.name.startsWith('Série'))
 const [sel,set]=useState(0),id=sel||leagues[0]?.id
 if(!id)return <p className="empty">Cadastre a Série A ou B primeiro.</p>
 return <><Pick d={{...d,competitions:leagues}} value={id} set={set}/><p>Marque os clubes que disputam.</p>{d.clubs.map(c=>{const e=d.entries.find(x=>x.competition_id===id&&x.club_id===c.id);return <label key={c.id} className="card check"><input type="checkbox" checked={!!e} onChange={async()=>done((e?await db.from('entries').delete().eq('id',e.id):await db.from('entries').insert({competition_id:id,club_id:c.id})).error)}/>{c.name}</label>})}</>
}
export function Amistoso({d,done}:P){
 async function add(e:FormEvent){
  e.preventDefault()
  const el=e.target as HTMLFormElement,f=new FormData(el),home=+f.get('home')!,away=+f.get('away')!,date=f.get('kickoff') as string
  if(home===away)return done({message:'Escolha dois clubes diferentes.'})
  let id=d.competitions.find(c=>c.name==='Amistosos')?.id
  if(!id){const r=await db.from('competitions').insert({name:'Amistosos',season:'1'}).select().single();if(r.error)return done(r.error);id=r.data.id}
  const en=await db.from('entries').upsert([home,away].map(club_id=>({competition_id:id,club_id})),{onConflict:'competition_id,club_id',ignoreDuplicates:true})
  if(en.error)return done(en.error)
  const {error}=await db.from('matches').insert({competition_id:id,round:1,home_id:home,away_id:away,kickoff:date?new Date(date).toISOString():null})
  if(!error)el.reset()
  done(error)
 }
 return <form onSubmit={add}>{[['home','Mandante'],['away','Visitante']].map(([k,l])=><label key={k}>{l}<select name={k} required><option value="">Selecione</option>{d.clubs.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label>)}
  <label>Data e hora (opcional)<input name="kickoff" type="datetime-local"/></label><button>Criar amistoso</button><p>Depois, lance o placar em Lançar placar, campeonato Amistosos.</p></form>
}
export function Historico({d,done}:P){
 const [sel,set]=useState<number[]>([])
 const name=(id:number)=>d.clubs.find(c=>c.id===id)?.name
 const list=[...d.matches].sort((a,b)=>(b.kickoff??'').localeCompare(a.kickoff??'')||b.id-a.id)
 const all=list.length>0&&sel.length===list.length
 async function remove(){
  if(!confirm(`Excluir ${sel.length} partida(s) e os gols delas? Não dá para desfazer.`))return
  const {error}=await db.from('matches').delete().in('id',sel)
  if(!error)set([])
  done(error)
 }
 if(!list.length)return <p className="empty">Nenhuma partida no histórico.</p>
 return <><label className="card check"><input type="checkbox" checked={all} onChange={()=>set(all?[]:list.map(m=>m.id))}/>Selecionar todas</label>
  <button disabled={!sel.length} onClick={remove}>Excluir selecionadas ({sel.length})</button>
  {list.map(m=>{const c=d.competitions.find(x=>x.id===m.competition_id);return <label key={m.id} className="card check"><input type="checkbox" checked={sel.includes(m.id)} onChange={()=>set(s=>s.includes(m.id)?s.filter(x=>x!==m.id):[...s,m.id])}/>
   <span>{name(m.home_id)} {m.status==='agendada'?'x':`${m.home_goals??0} x ${m.away_goals??0}`} {name(m.away_id)}<br/><small>{c?.name} {c?.season}, {m.status}{m.kickoff&&', '+new Date(m.kickoff).toLocaleString('pt-BR')}</small></span></label>})}</>
}
