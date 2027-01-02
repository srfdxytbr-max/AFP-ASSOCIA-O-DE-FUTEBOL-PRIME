import {useEffect,useState,FormEvent} from 'react'
import {db,Data} from './db'
import Highlights from './Highlights'
import {Coaches} from './Coach'
import {Placar,Participantes,Amistoso,Historico} from './Quick'
type F=[key:string,label:string,type?:string,options?:[any,string][]]

export default function Admin({d,refresh}:{d:Data;refresh:()=>void}){
 const [uid,setUid]=useState<string>(),[admins,setAdmins]=useState<any[]>([]),[tab,setTab]=useState('placar'),[edit,setEdit]=useState<any>({}),[msg,setMsg]=useState(''),[n,setN]=useState(0),[size,setSize]=useState(8),[owner,setOwner]=useState(false)
 const loadAdmins=()=>db.from('admins').select('*').then(r=>setAdmins(r.data??[]))
 useEffect(()=>{const s=db.auth.onAuthStateChange((_,x)=>{setUid(x?.user.id);setTimeout(loadAdmins)});return()=>s.data.subscription.unsubscribe()},[])
 const done=(e:any)=>{setMsg(e?e.message:'Salvo.');if(!e){setN(x=>x+1);setEdit({});refresh();loadAdmins()}}
 const values=(e:FormEvent)=>{e.preventDefault();return new FormData(e.target as HTMLFormElement)}
 useEffect(()=>{setOwner(false);if(uid)db.rpc('is_owner').then(r=>setOwner(r.data===true))},[uid])
 if(!uid)return <form onSubmit={async e=>{const f=values(e);const {error}=await db.auth.signInWithPassword({email:f.get('email') as string,password:f.get('senha') as string});setMsg(error?.message??'')}}>
  <h1>Diretoria</h1><input name="email" type="email" placeholder="E-mail" required/><input name="senha" type="password" placeholder="Senha" required/><button>Entrar</button><p role="alert">{msg}</p></form>
 if(!admins.some(a=>a.user_id===uid))return <p>Esta conta não tem acesso à diretoria. <button onClick={()=>db.auth.signOut()}>Sair</button></p>

 const clubs:[any,string][]=d.clubs.map(c=>[c.id,c.name]),comps:[any,string][]=d.competitions.map(c=>[c.id,`${c.name} ${c.season}`])
 const forms:Record<string,[string,F[]]>={
  clubs:['Clubes',[['name','Nome oficial'],['acronym','Sigla'],['president','Responsável'],['info','Informações'],['crest','Escudo','file']]],
  players:['Jogadores',[['club_id','Clube','select',clubs],['name','Nome'],['number','Número','number'],['position','Posição'],['photo','Foto','file']]],
  competitions:['Campeonatos',[['name','Competição','select',['Série A','Série B',...(edit.id?['Copa do Brasil','AFP Champs']:[])].map(s=>[s,s])],['season','Temporada'],['champion_id','Campeão','select',clubs]]],
  entries:['Participantes',[['competition_id','Campeonato','select',comps],['club_id','Clube','select',clubs]]],
  matches:['Partidas',[['competition_id','Campeonato','select',comps],['round','Rodada','number'],['home_id','Mandante','select',clubs],['away_id','Visitante','select',clubs],['kickoff','Data e hora','datetime-local'],['home_goals','Gols mandante','number'],['away_goals','Gols visitante','number'],['pen_home','Pênaltis mandante','number'],['pen_away','Pênaltis visitante','number'],['status','Status','select',['agendada','em andamento','finalizada'].map(s=>[s,s])]]],
  zones:['Zonas',[['competition_id','Campeonato','select',comps],['from_pos','Da posição','number'],['to_pos','Até a posição','number'],['color','Cor','select',['verde','amarelo','vermelho'].map(s=>[s,s])],['label','Legenda']]]}
 const fields=(forms[tab]?.[1]??[]).filter(f=>f[0]!=='champion_id'||edit.id)
 const show=(row:any)=>fields.filter(f=>f[2]!=='file').map(([k,,,o])=>o?o.find(x=>x[0]===row[k])?.[1]:k==='kickoff'&&row[k]?new Date(row[k]).toLocaleString('pt-BR'):row[k]).filter(x=>x!=null&&x!=='').join(' | ')
 const local=(v:string)=>v?new Date(+new Date(v)-new Date(v).getTimezoneOffset()*6e4).toISOString().slice(0,16):''
 async function save(e:FormEvent){
  const f=values(e),row:any={}
  for(const [k,,type] of fields){
   const v=f.get(k)
   if(type==='file'){const file=v as File;if(!file.size)continue
    const path=crypto.randomUUID()+'-'+file.name.replace(/[^\w.]/g,'_')
    const up=await db.storage.from('escudos').upload(path,file);if(up.error)return done(up.error)
    row[k==='photo'?'photo_url':'crest_url']=db.storage.from('escudos').getPublicUrl(path).data.publicUrl}
   else row[k]=v===''?null:k==='kickoff'?new Date(v as string).toISOString():v
  }
  if(row.status===null)row.status='agendada'
  done((edit.id?await db.from(tab).update(row).eq('id',edit.id):await db.from(tab).insert(row)).error)
 }
 const item=(row:any)=><p key={row.id} className="card">{show(row)}<button onClick={()=>setEdit(row)}>Editar</button><button onClick={async()=>{const comp=tab==='competitions'
   if(!confirm(comp?'Excluir o campeonato e TODOS os jogos dele?':'Excluir este item?'))return
   if(comp){const r=await db.from('matches').delete().eq('competition_id',row.id);if(r.error)return done(r.error)}
   done((await db.from(tab).delete().eq('id',row.id)).error)}}>Excluir</button></p>
 return <><h1>Painel da diretoria</h1><div className="flex flex-wrap gap-2">{[['placar','Lançar placar'],['clubs','Clubes'],['players','Jogadores'],['competitions','Campeonatos'],['entries','Participantes'],['matches','Partidas'],['mata','Mata-mata'],['amistoso','Amistoso'],['historico','Histórico'],['zones','Zonas'],['coaches','Técnicos'],['admins','Administradores'],...(owner?[['destaques','Cargos']]:[])].map(([k,l])=><button key={k} aria-pressed={tab===k} onClick={()=>{setTab(k);setEdit({});setMsg('')}}>{l}</button>)}<button onClick={()=>db.auth.signOut()}>Sair</button></div><p role="status">{msg}</p>
 {tab==='destaques'?<Highlights d={d} done={done}/>:tab==='coaches'?<Coaches d={d} done={done}/>:tab==='historico'?<Historico d={d} done={done}/>:tab==='amistoso'?<Amistoso d={d} done={done}/>:tab==='placar'?<Placar d={d} done={done}/>:tab==='entries'?<Participantes d={d} done={done}/>:tab==='mata'?<form key={n} onSubmit={async e=>{const f=values(e),ids=f.getAll('club').map(Number);if(new Set(ids).size!==ids.length)return setMsg('Há clube repetido.');done((await db.rpc('criar_mata_mata',{p_name:f.get('name'),p_season:f.get('season'),p_clubs:ids})).error)}}>
  <label>Competição<select name="name"><option>Copa do Brasil</option><option>AFP Champs</option></select></label><label>Temporada<input name="season" required/></label>
  <label>Quantidade de times<select value={size} onChange={e=>setSize(+e.target.value)}>{[2,4,8,16,32].map(x=><option key={x}>{x}</option>)}</select></label>
  {Array.from({length:size},(_,i)=><label key={i}>Jogo {(i>>1)+1}, {i%2?'visitante':'mandante'}<select name="club" required><option value="">Selecione</option>{clubs.map(x=><option key={x[0]} value={x[0]}>{x[1]}</option>)}</select></label>)}
  <button>Gerar chaveamento</button><p role="status">{msg}</p></form>
 :tab==='admins'?<><form onSubmit={async e=>{const email=values(e).get('email');done((await db.rpc('add_admin',{p_email:email})).error)}}><input name="email" type="email" placeholder="E-mail da conta" required/><button>Adicionar administrador</button></form>
  {admins.map(a=><p key={a.user_id} className="card">{a.email}{a.user_id!==uid&&<button onClick={async()=>confirm('Remover acesso?')&&done((await db.from('admins').delete().eq('user_id',a.user_id)).error)}>Remover</button>}</p>)}</>
 :<><form key={tab+edit.id+'-'+n} onSubmit={save}>{fields.map(([k,l,type,o])=><label key={k}>{l}{o?<select name={k} defaultValue={edit[k]??''}><option value="">Selecione</option>{o.map(x=><option key={x[0]} value={x[0]}>{x[1]}</option>)}</select>
   :<input name={k} type={type??'text'} min={type==='number'?0:undefined} accept={type==='file'?'image/*':undefined} defaultValue={type==='file'?undefined:k==='kickoff'?local(edit[k]):edit[k]??''}/>}</label>)}
   <button>{edit.id?'Salvar alterações':'Adicionar'}</button>{edit.id&&<button type="button" onClick={()=>setEdit({})}>Cancelar</button>}<p role="status">{msg}</p></form>
  {tab==='players'
   ?d.clubs.map(c=>{const list=d.players.filter(x=>x.club_id===c.id);return list.length?<details key={c.id} className="grupo"><summary>{c.name} ({list.length})</summary>{list.sort((a,b)=>(a.number??999)-(b.number??999)).map(item)}</details>:null})
   :d[tab as keyof Data].map(item)}</>}</>
}
