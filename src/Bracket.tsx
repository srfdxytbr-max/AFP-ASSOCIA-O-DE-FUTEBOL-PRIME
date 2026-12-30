import type {Data} from './db'
const phase=(n:number)=>({1:'Final',2:'Semifinal',4:'Quartas de final',8:'Oitavas de final'} as Record<number,string>)[n]??'Primeira fase'
export default function Bracket({d,comp,Crest}:{d:Data;comp:any;Crest:(p:{c:any})=>any}){
 const ms=d.matches.filter(m=>m.competition_id===comp.id&&m.slot!=null)
 const first=ms.filter(m=>m.round===1).length
 if(!first)return <p className="empty">Chaveamento ainda não gerado.</p>
 const rounds=Math.log2(first)+1,club=(id:number)=>d.clubs.find(c=>c.id===id)
 const team=(m:any,side:'home'|'away')=>{const c=m&&club(m[side+'_id']);return <div>{c?<><Crest c={c}/><span>{c.name}</span></>:<span className="tbd">A definir</span>}<b>{m?.[side+'_goals']}{m?.['pen_'+side]!=null&&<small> ({m['pen_'+side]})</small>}</b></div>}
 return <><div className="bracket">{Array.from({length:rounds},(_,r)=>{const n=first>>r;return <div key={r}><h3>{phase(n)}</h3><ol>{Array.from({length:n},(_,s)=>{const m=ms.find(x=>x.round===r+1&&x.slot===s);return <li key={s}>{team(m,'home')}{team(m,'away')}</li>})}</ol></div>})}</div>
  {comp.champion_id&&<p className="champion"><Crest c={club(comp.champion_id)}/><span><small>Campeão</small><b>{club(comp.champion_id)?.name}</b></span></p>}</>
}
