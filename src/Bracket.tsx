import type {Data} from './db'
export default function Bracket({d,comp}:{d:Data;comp:any;Crest?:unknown}){
 const ms=d.matches.filter(m=>m.competition_id===comp.id&&m.slot!=null)
 const first=ms.filter(m=>m.round===1).length
 if(!first)return <p className="empty">Chaveamento ainda não gerado.</p>
 const rounds=Math.log2(first)+1
 const get=(r:number,s:number)=>ms.find(m=>m.round===r&&m.slot===s)
 const winner=(m:any)=>m?.status!=='finalizada'?undefined:m.home_goals+(m.pen_home??0)/1000>m.away_goals+(m.pen_away??0)/1000?m.home_id:m.away_id
 const score=(m:any)=>m&&m.status!=='agendada'?`${m.home_goals??0}${m.pen_home!=null?` (${m.pen_home})`:''} x ${m.pen_away!=null?`(${m.pen_away}) `:''}${m.away_goals??0}`:''
 const when=(m:any)=>m?.status==='agendada'&&m.kickoff?new Date(m.kickoff).toLocaleString('pt-BR',{day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit'}):''
 const ball=(id?:number,cls='')=>{const c=d.clubs.find(c=>c.id===id);return <span className={'ball '+cls} title={c?.name}>{c&&(c.crest_url?<img src={c.crest_url} alt={c.name}/>:c.acronym)}</span>}
 const node=(r:number,s:number):any=>{const m=get(r,s);return <div className="node">
  <div className="kids">{r===1
   ?[m?.home_id,m?.away_id].map((id,k)=><div key={k} className="br">{ball(id)}</div>)
   :[0,1].map(i=><div key={i} className="br">{node(r-1,2*s+i)}</div>)}</div>
  <div className="win">{ball(winner(m))}<em>{score(m)||when(m)}</em></div></div>}
 const final=get(rounds,0),champ=d.clubs.find(c=>c.id===comp.champion_id)
 if(rounds===1){
  const team=(id?:number)=>{const c=d.clubs.find(c=>c.id===id);return <a className={'finalista'+(comp.champion_id===id?' venceu':'')} href={'#/clube/'+id}>{ball(id,'big')}<b>{c?.name}</b></a>}
  return <div className="chave"><div className="centro"><span className="taca">🏆</span><h2>Grande final</h2></div>
   <div className="duelo">{team(final?.home_id)}<strong>{score(final)||'x'}</strong>{team(final?.away_id)}</div>
   <p className="campeao">{champ?'Campeão: '+champ.name:final?.status==='em andamento'?'Ao vivo':when(final)?'Jogo em '+when(final):'Aguardando o jogo'}</p></div>
 }
 return <div className="chave"><h2>Fase mata-mata</h2><div className="lados">
  {rounds>1?<div className="lado">{node(rounds-1,0)}</div>:ball(final?.home_id)}
  <div className="centro"><span className="taca">🏆</span>{ball(comp.champion_id,'big')}<b>{champ?champ.name:'Final'}</b><em>{score(final)||when(final)}</em></div>
  {rounds>1?<div className="lado direita">{node(rounds-1,1)}</div>:ball(final?.away_id)}
 </div></div>
}
