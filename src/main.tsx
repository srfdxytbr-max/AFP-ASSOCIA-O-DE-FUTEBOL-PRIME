import {createRoot} from 'react-dom/client'
import {useEffect,useState} from 'react'
import {db,load,Data} from './db'
import {standings,Match} from './standings'
import Admin from './Admin'
import {Player,Search,Countdown,GoalFlash,Themed} from './More'
import {Stats,Trophies} from './Extras'
import {CoachArea,Posts} from './Coach'
import {scorers,Squad} from './Goals'
import Bracket from './Bracket'
import './index.css'

const club=(d:Data,id:number)=>d.clubs.find(c=>c.id===id)
function Crest({c}:{c:any}){return c?.crest_url?<img src={c.crest_url} alt="" className="crest"/>:<span className="crest">{c?.acronym}</span>}
function Games({d,list}:{d:Data;list:Match[]}){
 return list.length?<ul>{list.map(m=>{const h=club(d,m.home_id),a=club(d,m.away_id);return <li key={m.id} className="game">
  <small>{d.competitions.find(c=>c.id===m.competition_id)?.name==='Amistosos'?'Amistoso':'Rodada '+m.round}, {m.kickoff?new Date(m.kickoff).toLocaleString('pt-BR',{dateStyle:'short',timeStyle:'short'}):'sem data'} ({m.status})</small>
  <div><span><Crest c={h}/>{h?.name}</span><b>{m.status==='agendada'?'x':`${m.home_goals??0} x ${m.away_goals??0}`}</b><span>{a?.name}<Crest c={a}/></span></div>
  {m.motm_id&&<small>⭐ Craque: {d.players.find(p=>p.id===m.motm_id)?.name}</small>}<div className="marcadores">{(['home','away'] as const).map(s=><p key={s}>{scorers(d,m,s).map(g=><small key={g.id}>{g.text}</small>)}</p>)}</div></li>})}</ul>:<p className="empty">Nenhuma partida por aqui ainda.</p>
}
function Table({d,comp,short}:{d:Data;comp:any;short?:boolean}){
 const ms=d.matches.filter(m=>m.competition_id===comp.id).sort((a,b)=>a.round-b.round)
 const rows=standings(d.entries.filter(e=>e.competition_id===comp.id).map(e=>e.club_id),ms)
 const own=d.zones.filter(z=>z.competition_id===comp.id),n=rows.length
 const up=Math.min(Math.round(n/4),n-1),down=n>=6?Math.round(n/6):0
 const zones=own.length?own:[...(up?[{id:'a',from_pos:2,to_pos:1+up,color:'verde',label:'Classificação'}]:[]),...(down?[{id:'r',from_pos:n-down+1,to_pos:n,color:'vermelho',label:'Rebaixamento'}]:[])]
 const cols=short?['J','SG','P'] as const:['J','V','E','D','GP','GC','SG','P'] as const
 const last=(id:number)=>ms.filter(m=>m.status==='finalizada'&&(m.home_id===id||m.away_id===id)).slice(-5).map(m=>{const x=(m.home_goals!-m.away_goals!)*(m.home_id===id?1:-1);return <i key={m.id} className={x>0?'w':x<0?'l':'e'} title={x>0?'Vitória':x<0?'Derrota':'Empate'}>{x>0?'✓':x<0?'✕':'–'}</i>})
 return <><div className="overflow-x-auto"><table><thead><tr><th>#</th><th>Clube</th>{cols.map(c=><th key={c}>{c==='P'?'Pts':c}</th>)}{!short&&<th>Últimos 5</th>}</tr></thead><tbody>
  {rows.slice(0,short?5:undefined).map((r,i)=><tr key={r.id}><td className={'zone '+(i===0?'azul':zones.find(z=>i+1>=z.from_pos&&i+1<=z.to_pos)?.color??'cinza')}>{i+1}</td>
  <td><a href={'#/clube/'+r.id}><Crest c={club(d,r.id)}/>{club(d,r.id)?.name}</a></td>{cols.map(c=><td key={c} className={c==='P'?'pts':''}>{r[c]}</td>)}{!short&&<td className="form">{last(r.id)}</td>}</tr>)}
 </tbody></table></div>
 {!short&&<p className="legend"><i className="azul"/>Líder {zones.map(z=><span key={z.id}><i className={z.color}/>{z.label} </span>)}<i className="cinza"/>Sem classificação especial</p>}</>
}
const menu:[string,string|[string,string][]][]=[['Início',''],
 ['Competições',[['serie/A','Série A'],['serie/B','Série B'],['copa/brasil','Copa do Brasil'],['copa/champs','AFP Champs']]],
 ['Clubes','clubes'],
 ['Buscar','busca'],
 ['Números',[['estatisticas','Estatísticas'],['trofeus','Troféus']]],
 ['Entrar',[['tecnico','Técnico'],['admin','Diretoria']]]]
const Title=({t,sub}:{t:string;sub?:string})=><header className="title"><h1>{t}</h1>{sub&&<p>{sub}</p>}</header>
function App(){
 const [d,setD]=useState<Data>(),[err,setErr]=useState(''),[route,setRoute]=useState(location.hash),[open,setOpen]=useState(false)
 const refresh=()=>load().then(x=>{setD(x);setErr('')}).catch(e=>setErr(e.message))
 useEffect(()=>{refresh();onhashchange=()=>{setRoute(location.hash);setOpen(false);scrollTo(0,0)}},[])
 useEffect(()=>{const t=setInterval(async()=>{const [r,g]=await Promise.all(['matches','goals'].map(t=>db.from(t).select('*').order('id')));if(!r.error)setD(x=>x&&{...x,matches:r.data,goals:g.data??x.goals})},15000);return()=>clearInterval(t)},[])
 const live=d?.matches.filter(m=>m.status==='em andamento')??[]
 const linkOf=(id:number)=>{const n=d?.competitions.find(c=>c.id===id)?.name??'';return n==='Amistosos'?'#/':n.startsWith('Série')?'#/serie/'+n.slice(-1):'#/copa/'+(n==='AFP Champs'?'champs':'brasil')}
 const [,page='',arg]=route.split('/')
 const path=arg&&(page==='serie'||page==='copa')?page+'/'+arg:page
 const current=(n:string)=>d?.competitions.filter(c=>c.name===n).sort((a,b)=>b.season.localeCompare(a.season))[0]
 const by=(a:Match,b:Match)=>(a.kickoff??'9').localeCompare(b.kickoff??'9')
 let body
 if(err)body=<p className="card" role="alert">Não foi possível carregar: {err}. <button onClick={refresh}>Tentar de novo</button></p>
 else if(!d)body=<p className="empty">Carregando…</p>
 else if(page==='estatisticas')body=<Stats d={d}/>
 else if(page==='trofeus')body=<Trophies d={d}/>
 else if(page==='tecnico')body=<CoachArea d={d} refresh={refresh}/>
 else if(page==='busca')body=<Search d={d}/>
 else if(page==='jogador')body=<Player d={d} id={+arg}/>
 else if(page==='admin')body=<Admin d={d} refresh={refresh}/>
 else if(page==='serie'){const c=current('Série '+arg);body=c?<><Title t={c.name} sub={'Temporada '+c.season}/><section className="panel"><Table d={d} comp={c}/></section>
  {[...new Set(d.matches.filter(m=>m.competition_id===c.id).map(m=>m.round))].sort((a,b)=>a-b).map(n=><section key={n}><h2>Rodada {n}</h2><Games d={d} list={d.matches.filter(m=>m.competition_id===c.id&&m.round===n).sort(by)}/></section>)}</>:<Title t={'Série '+arg} sub="Campeonato ainda não cadastrado."/>}
 else if(page==='copa'){const name=arg==='brasil'?'Copa do Brasil':'AFP Champs',c=current(name);body=<><Title t={name} sub={c?'Temporada '+c.season:'Ainda não cadastrada.'}/>{c&&<Bracket d={d} comp={c} Crest={Crest}/>}</>}
 else if(page==='clubes')body=<><Title t="Clubes filiados"/>{d.clubs.length?<div className="clubs">{d.clubs.map(c=><a key={c.id} href={'#/clube/'+c.id}><Crest c={c}/><b>{c.name}</b><small>{c.acronym}</small></a>)}</div>:<p className="empty">Nenhum clube cadastrado ainda.</p>}</>
 else if(page==='clube'){const c=club(d,+arg);body=c?<Themed src={c.crest_url}><header className="title profile"><Crest c={c}/><div><h1>{c.name}</h1><p>{c.acronym}, responsável: {c.president||'não informado'}</p></div></header>{c.info&&<p>{c.info}</p>}
  <p>{d.entries.filter(e=>e.club_id===c.id).map(e=>{const k=d.competitions.find(x=>x.id===e.competition_id);return <span key={e.id} className="tag">{k.name} {k.season}</span>})}</p><h2>Anúncios</h2><Posts d={d} club={c.id}/><Squad d={d} club={c.id}/><Trophies d={d} only={c.id}/><h2>Partidas</h2><Games d={d} list={d.matches.filter(m=>m.home_id===c.id||m.away_id===c.id).sort(by)}/></Themed>:<Title t="Clube não encontrado"/>}
 else{const champ=d.competitions.filter(c=>c.champion_id).sort((a,b)=>a.season.localeCompare(b.season)).pop()
  body=<><Countdown d={d}/>{champ&&<a className="champion" href={'#/clube/'+champ.champion_id}><Crest c={club(d,champ.champion_id)}/><span><small>Campeão vigente, {champ.name} {champ.season}</small><b>{club(d,champ.champion_id)?.name}</b></span></a>}
  <div className="cols"><section><h2>Próximas partidas</h2><Games d={d} list={d.matches.filter(m=>m.status!=='finalizada').sort(by).slice(0,4)}/></section>
  <section><h2>Últimos resultados</h2><Games d={d} list={d.matches.filter(m=>m.status==='finalizada').sort(by).reverse().slice(0,4)}/></section>
  {['A','B'].map(n=>{const c=current('Série '+n);return <section key={n} className="panel"><h2><a href={'#/serie/'+n}>Série {n}</a></h2>{c?<Table d={d} comp={c} short/>:<p className="empty">Ainda não cadastrada.</p>}</section>})}</div></>}
 return <><nav><a className="brand" href="#/"><img src="/logo.png" alt=""/>Associação de Futebol Prime</a>
  <button className="burger" aria-expanded={open} onClick={()=>setOpen(!open)}>Menu</button>
  <div className={open?'menu open':'menu'}>{menu.map(([label,to])=>typeof to==='string'
   ?<a key={label} href={'#/'+to} aria-current={path===to?'page':undefined}>{label}</a>
   :<details key={label+route} className="drop" name="menu"><summary aria-current={to.some(x=>x[0]===path)?'page':undefined}>{label}</summary><div>{to.map(([t,l])=><a key={t} href={'#/'+t} aria-current={path===t?'page':undefined}>{l}</a>)}</div></details>)}<a className="discord" href="https://discord.gg/CkfmCYFXp4" target="_blank" rel="noreferrer"><img src="/discord.png" alt=""/>Discord</a></div>{live.length>0&&<div className="live" aria-live="polite"><strong>Ao vivo</strong>{live.map(m=><a key={m.id} href={linkOf(m.competition_id)}><Crest c={club(d!,m.home_id)}/>{club(d!,m.home_id)?.acronym}<b>{m.home_goals??0} x {m.away_goals??0}</b>{club(d!,m.away_id)?.acronym} <Crest c={club(d!,m.away_id)}/></a>)}</div>}</nav>
  {page===''&&<div className="hero"><img className="emblem" src="/logo.png" alt="Logo da AFP"/><div><h1>Associação de Futebol Prime</h1><p>O futebol MPS em um novo nível.</p><a className="cta" href="#/serie/A">Ver classificação</a><a className="cta ghost" href="#/clubes">Conhecer os clubes</a></div></div>}
  <main key={route}>{body}</main><GoalFlash d={d}/><footer>AFP, Associação de Futebol Prime. Competições oficiais de futebol MPS no Roblox.</footer></>
}
createRoot(document.getElementById('root')!).render(<App/>)
