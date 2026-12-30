import {createClient} from 'npm:@supabase/supabase-js@2'
export type Match={id:number;competition_id:number;round:number;home_id:number;away_id:number;kickoff:string|null;home_goals:number|null;away_goals:number|null;status:string;slot?:number|null}
export type Row={id:number;P:number;J:number;V:number;E:number;D:number;GP:number;GC:number;SG:number}
function tally(ids:number[],ms:Match[]){
 const t=new Map<number,Row>(ids.map(id=>[id,{id,P:0,J:0,V:0,E:0,D:0,GP:0,GC:0,SG:0}]))
 for(const m of ms){
  const h=t.get(m.home_id),a=t.get(m.away_id)
  if(m.status!=='finalizada'||!h||!a)continue
  for(const [r,f,c] of [[h,m.home_goals!,m.away_goals!],[a,m.away_goals!,m.home_goals!]] as const){
   r.J++;r.GP+=f;r.GC+=c;r.SG=r.GP-r.GC
   if(f>c){r.V++;r.P+=3}else if(f===c){r.E++;r.P++}else r.D++
  }
 }
 return t
}
const base=(a:Row,b:Row)=>b.P-a.P||b.V-a.V||b.SG-a.SG||b.GP-a.GP
export function standings(ids:number[],ms:Match[]):Row[]{
 const rows=[...tally(ids,ms).values()].sort(base)
 const out:Row[]=[]
 for(let i=0;i<rows.length;){
  const tied=rows.filter(r=>base(r,rows[i])===0)
  const h=tally(tied.map(r=>r.id),ms)
  out.push(...tied.sort((a,b)=>base(h.get(a.id)!,h.get(b.id)!)||a.id-b.id))
  i+=tied.length
 }
 return out
}

const db=createClient(Deno.env.get('SUPABASE_URL')!,Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
const all=async(q:any)=>{const {data,error}=await q;if(error)throw error;return data}
Deno.serve(async()=>{
 const hook=Deno.env.get('DISCORD_WEBHOOK_URL')!
 const [comp]=await all(db.from('competitions').select('*').eq('name','Série A').order('season',{ascending:false}).limit(1))
 if(!comp)return new Response('sem Série A')
 const entries=await all(db.from('entries').select('club_id').eq('competition_id',comp.id))
 const matches=await all(db.from('matches').select('*').eq('competition_id',comp.id))
 const clubs=await all(db.from('clubs').select('id,name'))
 const n=(v:number)=>String(v).padStart(4)
 const lines=standings(entries.map((e:any)=>e.club_id),matches).map((r,i)=>
  String(i+1).padStart(2)+' '+(clubs.find((c:any)=>c.id===r.id)?.name??'?').replace(/`/g,'').slice(0,14).padEnd(14)+n(r.P)+n(r.J)+n(r.SG))
 const body=JSON.stringify({allowed_mentions:{parse:[]},content:`**Série A ${comp.season}**\n\`\`\`\n #  ${'Clube'.padEnd(13)} Pts   J  SG\n${lines.join('\n')}\n\`\`\``.slice(0,2000)})
 const init={headers:{'Content-Type':'application/json'},body}
 const [saved]=await all(db.from('discord_msg').select('message_id'))
 if(saved){
  const r=await fetch(`${hook}/messages/${saved.message_id}`,{method:'PATCH',...init})
  if(r.ok)return new Response('atualizada')
  if(r.status!==404)return new Response('erro do Discord '+r.status,{status:502})
 }
 const r=await fetch(hook+'?wait=true',{method:'POST',...init})
 if(!r.ok)return new Response('erro do Discord '+r.status,{status:502})
 await all(db.from('discord_msg').upsert({id:1,message_id:(await r.json()).id}))
 return new Response('publicada')
})
