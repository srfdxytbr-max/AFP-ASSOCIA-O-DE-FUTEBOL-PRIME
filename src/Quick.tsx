import {useState,FormEvent} from 'react'
import {db,Data} from './db'
import {GoalEditor} from './Goals'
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
   <div><button value="finalizada">Encerrar jogo</button> <button value="em andamento">Salvar ao vivo</button></div></form><GoalEditor d={d} m={m} done={done}/></div>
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
