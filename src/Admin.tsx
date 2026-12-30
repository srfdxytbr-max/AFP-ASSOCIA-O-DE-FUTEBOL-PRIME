import {useEffect,useState,FormEvent} from 'react'
import {db,Data} from './db'
type F=[key:string,label:string,type?:string,options?:[any,string][]]

export default function Admin({d,refresh}:{d:Data;refresh:()=>void}){
 const [uid,setUid]=useState<string>(),[admins,setAdmins]=useState<any[]>([]),[tab,setTab]=useState('clubs'),[edit,setEdit]=useState<any>({}),[msg,setMsg]=useState('')
 const loadAdmins=()=>db.from('admins').select('*').then(r=>setAdmins(r.data??[]))
 useEffect(()=>{const s=db.auth.onAuthStateChange((_,x)=>{setUid(x?.user.id);setTimeout(loadAdmins)});return()=>s.data.subscription.unsubscribe()},[])
 const done=(e:any)=>{setMsg(e?e.message:'Salvo.');if(!e){setEdit({});refresh();loadAdmins()}}
 const values=(e:FormEvent)=>{e.preventDefault();return new FormData(e.target as HTMLFormElement)}
 if(!uid)return <form onSubmit={async e=>{const f=values(e);const {error}=await db.auth.signInWithPassword({email:f.get('email') as string,password:f.get('senha') as string});setMsg(error?.message??'')}}>
  <h1>Diretoria</h1><input name="email" type="email" placeholder="E-mail" required/><input name="senha" type="password" placeholder="Senha" required/><button>Entrar</button><p role="alert">{msg}</p></form>
 if(!admins.some(a=>a.user_id===uid))return <p>Esta conta não tem acesso à diretoria. <button onClick={()=>db.auth.signOut()}>Sair</button></p>

 const clubs:[any,string][]=d.clubs.map(c=>[c.id,c.name]),comps:[any,string][]=d.competitions.map(c=>[c.id,`${c.name} ${c.season}`])
 const forms:Record<string,[string,F[]]>={
  clubs:['Clubes',[['name','Nome oficial'],['acronym','Sigla'],['president','Responsável'],['info','Informações'],['crest','Escudo','file']]],
  competitions:['Campeonatos',[['name','Nome (ex.: Série A)'],['season','Temporada'],['champion_id','Campeão','select',clubs]]],
  entries:['Participantes',[['competition_id','Campeonato','select',comps],['club_id','Clube','select',clubs]]],
  matches:['Partidas',[['competition_id','Campeonato','select',comps],['round','Rodada','number'],['home_id','Mandante','select',clubs],['away_id','Visitante','select',clubs],['kickoff','Data e hora','datetime-local'],['home_goals','Gols mandante','number'],['away_goals','Gols visitante','number'],['status','Status','select',['agendada','em andamento','finalizada'].map(s=>[s,s])]]],
  zones:['Zonas',[['competition_id','Campeonato','select',comps],['from_pos','Da posição','number'],['to_pos','Até a posição','number'],['color','Cor','select',['verde','amarelo','vermelho'].map(s=>[s,s])],['label','Legenda']]]}
 const fields=forms[tab]?.[1]??[]
 const show=(row:any)=>fields.filter(f=>f[2]!=='file').map(([k,,,o])=>o?o.find(x=>x[0]===row[k])?.[1]:k==='kickoff'&&row[k]?new Date(row[k]).toLocaleString('pt-BR'):row[k]).filter(x=>x!=null&&x!=='').join(' | ')
 const local=(v:string)=>v?new Date(+new Date(v)-new Date(v).getTimezoneOffset()*6e4).toISOString().slice(0,16):''
 async function save(e:FormEvent){
  const f=values(e),row:any={}
  for(const [k,,type] of fields){
   const v=f.get(k)
   if(type==='file'){const file=v as File;if(!file.size)continue
    const path=crypto.randomUUID()+'-'+file.name.replace(/[^\w.]/g,'_')
    const up=await db.storage.from('escudos').upload(path,file);if(up.error)return done(up.error)
    row.crest_url=db.storage.from('escudos').getPublicUrl(path).data.publicUrl}
   else row[k]=v===''?null:k==='kickoff'?new Date(v as string).toISOString():v
  }
  if(row.status===null)row.status='agendada'
  done((edit.id?await db.from(tab).update(row).eq('id',edit.id):await db.from(tab).insert(row)).error)
 }
 return <><h1>Painel da diretoria</h1><div className="flex flex-wrap gap-2">{[...Object.entries(forms).map(([k,v])=>[k,v[0]]),['admins','Administradores']].map(([k,l])=><button key={k} aria-pressed={tab===k} onClick={()=>{setTab(k);setEdit({});setMsg('')}}>{l}</button>)}<button onClick={()=>db.auth.signOut()}>Sair</button></div><p role="status">{msg}</p>
 {tab==='admins'?<><form onSubmit={async e=>{const email=values(e).get('email');done((await db.rpc('add_admin',{p_email:email})).error)}}><input name="email" type="email" placeholder="E-mail da conta" required/><button>Adicionar administrador</button></form>
  {admins.map(a=><p key={a.user_id} className="card">{a.email}{a.user_id!==uid&&<button onClick={async()=>confirm('Remover acesso?')&&done((await db.from('admins').delete().eq('user_id',a.user_id)).error)}>Remover</button>}</p>)}</>
 :<><form key={tab+edit.id} onSubmit={save}>{fields.map(([k,l,type,o])=><label key={k}>{l}{o?<select name={k} defaultValue={edit[k]??''}><option value="">Selecione</option>{o.map(x=><option key={x[0]} value={x[0]}>{x[1]}</option>)}</select>
   :<input name={k} type={type??'text'} min={type==='number'?0:undefined} accept={type==='file'?'image/*':undefined} defaultValue={type==='file'?undefined:k==='kickoff'?local(edit[k]):edit[k]??''}/>}</label>)}
   <button>{edit.id?'Salvar alterações':'Adicionar'}</button>{edit.id&&<button type="button" onClick={()=>setEdit({})}>Cancelar</button>}</form>
  {d[tab as keyof Data].map(row=><p key={row.id} className="card">{show(row)}<button onClick={()=>setEdit(row)}>Editar</button><button onClick={async()=>confirm('Excluir este item?')&&done((await db.from(tab).delete().eq('id',row.id)).error)}>Excluir</button></p>)}</>}</>
}
