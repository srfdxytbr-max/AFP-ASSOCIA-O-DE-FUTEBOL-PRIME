import {useEffect,useState,FormEvent} from 'react'
import {db,Data} from './db'
type P={d:Data;refresh:()=>void}
const fields=(e:FormEvent)=>{e.preventDefault();return new FormData(e.target as HTMLFormElement)}

export function CoachArea({d,refresh}:P){
 const [uid,setUid]=useState<string>(),[club,setClub]=useState<number>(),[msg,setMsg]=useState(''),[edit,setEdit]=useState<any>({}),[n,setN]=useState(0)
 useEffect(()=>{const s=db.auth.onAuthStateChange((_,x)=>{const id=x?.user.id;setUid(id);setClub(undefined)
  if(id)setTimeout(()=>db.from('coaches').select('club_id').eq('user_id',id).then(r=>setClub(r.data?.[0]?.club_id)))});return()=>s.data.subscription.unsubscribe()},[])
 const done=(e:any)=>{setMsg(e?e.message:'Salvo.');if(!e){setEdit({});setN(x=>x+1);refresh()}}
 async function auth(e:FormEvent){
  const f=fields(e),up=(e.nativeEvent as SubmitEvent).submitter?.getAttribute('value')==='criar'
  const cred={email:f.get('email') as string,password:f.get('senha') as string}
  const {error}=up?await db.auth.signUp({...cred,options:{emailRedirectTo:location.origin}}):await db.auth.signInWithPassword(cred)
  setMsg(error?error.message:up?'Conta criada. Confirme pelo link enviado ao seu e-mail e peça o cargo à diretoria.':'')
 }
 if(!uid)return <form onSubmit={auth}><h1>Área do técnico</h1><input name="email" type="email" placeholder="E-mail" required/><input name="senha" type="password" placeholder="Senha (mínimo 6)" minLength={6} required/><button value="entrar">Entrar</button><button value="criar">Criar conta</button><p role="status">{msg}</p></form>
 const c=d.clubs.find(c=>c.id===club)
 if(!c)return <p className="card">Sua conta ainda não tem um clube. Peça o cargo de técnico à diretoria. <button onClick={()=>db.auth.signOut()}>Sair</button></p>
 async function player(e:FormEvent){
  const f=fields(e),num=f.get('number'),file=f.get('photo') as File
  const row:any={club_id:c!.id,name:f.get('name'),number:num?+num:null,position:f.get('position')||null}
  if(file.size){const path=`jogadores/${c!.id}/${crypto.randomUUID()}`
   const up=await db.storage.from('escudos').upload(path,file);if(up.error)return done(up.error)
   row.photo_url=db.storage.from('escudos').getPublicUrl(path).data.publicUrl}
  done((edit.id?await db.from('players').update(row).eq('id',edit.id):await db.from('players').insert(row)).error)
 }
 return <><h1>{c.name}</h1><button onClick={()=>db.auth.signOut()}>Sair</button><p role="status">{msg}</p>
  <h2>Jogadores</h2><form key={'p'+edit.id+n} onSubmit={player}>
   <label>Nome<input name="name" required defaultValue={edit.name}/></label><label>Número<input name="number" type="number" min="0" defaultValue={edit.number??''}/></label>
   <label>Posição<input name="position" defaultValue={edit.position??''}/></label><label>Foto<input name="photo" type="file" accept="image/png,image/jpeg"/></label>
   <button>{edit.id?'Salvar alterações':'Adicionar jogador'}</button>{edit.id&&<button type="button" onClick={()=>setEdit({})}>Cancelar</button>}</form>
  {d.players.filter(p=>p.club_id===c.id).map(p=><p key={p.id} className="card">{p.name}<button onClick={()=>setEdit(p)}>Editar</button><button onClick={async()=>confirm('Excluir jogador?')&&done((await db.from('players').delete().eq('id',p.id)).error)}>Excluir</button></p>)}
  <h2>Anúncios</h2><form key={'a'+n} onSubmit={async e=>{const f=fields(e);const r=await db.from('announcements').insert({club_id:c.id,body:f.get('body')}).select('id').single()
   done(r.error??(await db.from('announcements').delete().eq('club_id',c.id).lt('id',r.data!.id)).error)}}><textarea name="body" required maxLength={1000} rows={4} placeholder="Escreva o anúncio"/><button>Publicar</button></form>
  <Posts d={d} club={c.id} remove={async id=>done((await db.from('announcements').delete().eq('id',id)).error)}/></>
}
export function Posts({d,club,remove}:{d:Data;club:number;remove?:(id:number)=>void}){
 const list=d.announcements.filter(a=>a.club_id===club).slice(-1)
 return list.length?<>{list.map(a=><article key={a.id} className="anuncio"><p>{a.body}</p><small>{new Date(a.created_at).toLocaleString('pt-BR')}</small>{remove&&<button onClick={()=>confirm('Apagar anúncio?')&&remove(a.id)}>Apagar</button>}</article>)}</>:<p className="empty">Nenhum anúncio ainda.</p>
}
export function Coaches({d,done}:{d:Data;done:(e:any)=>void}){
 const [list,setList]=useState<any[]>([])
 const get=()=>db.from('coaches').select('*').then(r=>setList(r.data??[]))
 useEffect(()=>{get()},[])
 return <><form onSubmit={async e=>{const f=fields(e);const {error}=await db.rpc('set_coach',{p_email:f.get('email'),p_club:+f.get('club')!});done(error);get()}}>
  <label>E-mail da conta<input name="email" type="email" required/></label><label>Clube<select name="club" required><option value="">Selecione</option>{d.clubs.map(c=><option key={c.id} value={c.id}>{c.name}</option>)}</select></label><button>Dar cargo de técnico</button></form>
  {list.map(t=><p key={t.user_id} className="card">{t.email}: {d.clubs.find(c=>c.id===t.club_id)?.name}<button onClick={async()=>{if(!confirm('Remover o cargo?'))return;done((await db.from('coaches').delete().eq('user_id',t.user_id)).error);get()}}>Remover</button></p>)}</>
}
