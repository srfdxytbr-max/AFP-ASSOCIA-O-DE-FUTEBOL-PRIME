export type Match={id:number;competition_id:number;round:number;home_id:number;away_id:number;kickoff:string|null;home_goals:number|null;away_goals:number|null;status:string;slot?:number|null;motm_id?:number|null}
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
