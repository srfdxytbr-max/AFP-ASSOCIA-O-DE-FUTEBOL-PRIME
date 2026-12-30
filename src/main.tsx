import {createRoot} from 'react-dom/client'
import {useEffect,useState} from 'react'
import {load,Data} from './db'
import {standings,Match} from './standings'
import Admin from './Admin'
import './index.css'

const club=(d:Data,id:number)=>d.clubs.find(c=>c.id===id)
function Crest({c}:{c:any}){return c?.crest_url?<img src={c.crest_url} alt="" className="crest"/>:<span className="crest">{c?.acronym}</span>}
function Games({d,list}:{d:Data;list:Match[]}){
 return list.length?<ul>{list.map(m=>{const h=club(d,m.home_id),a=club(d,m.away_id);return <li key={m.id} className="game">
  <small>Rodada {m.round}, {m.kickoff?new Date(m.kickoff).toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'}):'sem data'} ({m.status})</small>
  <div><span><Crest c={h}/>{h?.name}</span><b>{m.status==='agendada'?'x':`${m.home_goals??0} x ${m.away_goals??0}`}</b><span>{a?.name}<Crest c={a}/></span></div></li>})}</ul>:<p>Nenhuma partida por aqui ainda.</p>
}
function Table({d,comp,short}:{d:Data;comp:any;short?:boolean}){
 const rows=standings(d.entries.filter(e=>e.competition_id===comp.id).map(e=>e.club_id),d.matches.filter(m=>m.competition_id===comp.id))
 const zones=d.zones.filter(z=>z.competition_id===comp.id)
 const cols=short?['P','J','SG'] as const:['P','J','V','E','D','GP','GC','SG'] as const
 return <><div className="overflow-x-auto"><table><thead><tr><th>#</th><th>Clube</th>{cols.map(c=><th key={c}>{c}</th>)}</tr></thead><tbody>
  {rows.slice(0,short?5:undefined).map((r,i)=><tr key={r.id}><td className={'zone '+(i===0?'azul':zones.find(z=>i+1>=z.from_pos&&i+1<=z.to_pos)?.color??'cinza')}>{i+1}</td>
  <td><a href={'#/clube/'+r.id}><Crest c={club(d,r.id)}/>{club(d,r.id)?.name}</a></td>{cols.map(c=><td key={c}>{r[c]}</td>)}</tr>)}
 </tbody></table></div>
 {!short&&<p className="legend"><i className="azul"/>Líder {zones.map(z=><span key={z.id}><i className={z.color}/>{z.label} </span>)}<i className="cinza"/>Sem classificação especial</p>}</>
}
function App(){
 const [d,setD]=useState<Data>(),[err,setErr]=useState(''),[route,setRoute]=useState(location.hash)
 const refresh=()=>load().then(x=>{setD(x);setErr('')}).catch(e=>setErr(e.message))
 useEffect(()=>{refresh();onhashchange=()=>setRoute(location.hash)},[])
 const [,page='',arg]=route.split('/')
 const current=(name:string)=>d?.competitions.filter(c=>c.name===name).sort((a,b)=>b.season.localeCompare(a.season))[0]
 let body
 if(err)body=<p role="alert">Não foi possível carregar: {err}. <button onClick={refresh}>Tentar de novo</button></p>
 else if(!d)body=<p>Carregando…</p>
 else if(page==='admin')body=<Admin d={d} refresh={refresh}/>
 else if(page==='serie'){const c=current('Série '+arg);body=c?<><h1>{c.name} {c.season}</h1><Table d={d} comp={c}/><h2>Rodadas e resultados</h2><Games d={d} list={d.matches.filter(m=>m.competition_id===c.id).sort((a,b)=>a.round-b.round)}/></>:<p>Campeonato ainda não cadastrado.</p>}
 else if(page==='clubes')body=<><h1>Clubes filiados</h1><div className="grid gap-3 sm:grid-cols-3">{d.clubs.map(c=><a key={c.id} className="card" href={'#/clube/'+c.id}><Crest c={c}/>{c.name}</a>)}</div></>
 else if(page==='clube'){const c=club(d,+arg);body=c?<><h1><Crest c={c}/>{c.name} ({c.acronym})</h1><p>Responsável: {c.president||'não informado'}</p><p>{c.info}</p>
  {d.entries.filter(e=>e.club_id===c.id).map(e=>{const k=d.competitions.find(x=>x.id===e.competition_id);return <p key={e.id}>Disputa: {k.name} {k.season}</p>})}<h2>Partidas</h2><Games d={d} list={d.matches.filter(m=>m.home_id===c.id||m.away_id===c.id)}/></>:<p>Clube não encontrado.</p>}
 else{const by=(a:Match,b:Match)=>(a.kickoff??'').localeCompare(b.kickoff??'')
  body=<><h1>Associação de Futebol Prime</h1><p className="slogan">O futebol MPS em um novo nível.</p>
  {d.competitions.filter(c=>c.champion_id).slice(-1).map(c=><p key={c.id} className="card">Campeão vigente: <Crest c={club(d,c.champion_id)}/><b>{club(d,c.champion_id)?.name}</b> ({c.name} {c.season})</p>)}
  <div className="grid gap-6 md:grid-cols-2">{['Série A','Série B'].map(n=>{const c=current(n);return <section key={n}><h2>{n}</h2>{c?<Table d={d} comp={c} short/>:<p>Ainda não cadastrada.</p>}</section>})}
  <section><h2>Últimos resultados</h2><Games d={d} list={d.matches.filter(m=>m.status==='finalizada').sort(by).reverse().slice(0,5)}/></section>
  <section><h2>Próximas partidas</h2><Games d={d} list={d.matches.filter(m=>m.status!=='finalizada').sort(by).slice(0,5)}/></section></div></>}
 return <><nav><a href="#/"><b>AFP</b></a><a href="#/serie/A">Série A</a><a href="#/serie/B">Série B</a><a href="#/clubes">Clubes</a><a href="#/admin">Diretoria</a></nav><main>{body}</main></>
}
createRoot(document.getElementById('root')!).render(<App/>)
