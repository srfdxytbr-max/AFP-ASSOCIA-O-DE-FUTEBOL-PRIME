import {useState,FormEvent} from 'react'
import {db,Data} from './db'
export default function Highlights({d,done}:{d:Data;done:(e:any)=>void}){
 const [edit,setEdit]=useState<any>({}),[n,setN]=useState(0)
 const finish=(e:any)=>{if(!e){setEdit({});setN(x=>x+1)}done(e)}
 const name=(id:number)=>{const p=d.players.find(p=>p.id===id);return p?`${p.name} (${d.clubs.find(c=>c.id===p.club_id)?.name})`:''}
 const values=(e:FormEvent)=>{e.preventDefault();return new FormData(e.target as HTMLFormElement)}
 return <><h2>{edit.id?'Editar cargo':'Criar cargo'}</h2>
  <form key={'r'+edit.id+n} onSubmit={async e=>{const f=values(e),row={name:(f.get('name') as string).trim(),color:f.get('color')};finish((edit.id?await db.from('roles').update(row).eq('id',edit.id):await db.from('roles').insert(row)).error)}}>
   <label>Nome do cargo<input name="name" required maxLength={40} defaultValue={edit.name}/></label><label>Cor<input name="color" type="color" className="cor" defaultValue={edit.color??'#2b7bff'}/></label>
   <button>{edit.id?'Salvar cargo':'Criar cargo'}</button>{edit.id&&<button type="button" onClick={()=>setEdit({})}>Cancelar</button>}</form>
  {d.roles.map(r=><p key={r.id} className="card"><b style={{color:r.color}}>{r.name}</b><button onClick={()=>setEdit(r)}>Editar</button><button onClick={async()=>confirm('Excluir o cargo? Quem o usa perde o destaque.')&&finish((await db.from('roles').delete().eq('id',r.id)).error)}>Excluir</button></p>)}
  <h2>Dar cargo</h2>
  <form key={'h'+n} onSubmit={async e=>{const f=values(e);finish((await db.from('highlights').upsert({player_id:+f.get('player')!,role_id:+f.get('role')!},{onConflict:'player_id'})).error)}}>
   <label>Jogador<select name="player" required><option value="">Selecione</option>{d.players.map(p=><option key={p.id} value={p.id}>{name(p.id)}</option>)}</select></label>
   <label>Cargo<select name="role" required><option value="">Selecione</option>{d.roles.map(r=><option key={r.id} value={r.id}>{r.name}</option>)}</select></label><button>Dar cargo</button></form>
  {d.highlights.map(h=><p key={h.id} className="card">{name(h.player_id)}: {d.roles.find(r=>r.id===h.role_id)?.name}<button onClick={async()=>finish((await db.from('highlights').delete().eq('id',h.id)).error)}>Remover</button></p>)}</>
}
