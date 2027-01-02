import {createClient} from '@supabase/supabase-js'
export const db=createClient(import.meta.env.VITE_SUPABASE_URL,import.meta.env.VITE_SUPABASE_ANON_KEY)
export const tables=['clubs','competitions','entries','matches','zones','players','goals','announcements','cards','highlights','roles','player_titles'] as const
export type Data=Record<typeof tables[number],any[]>
export async function load():Promise<Data>{
 const res=await Promise.all(tables.map(t=>db.from(t).select('*').order('id')))
 const err=res.slice(0,5).find(r=>r.error)?.error
 if(err)throw err
 return Object.fromEntries(tables.map((t,i)=>[t,res[i].data??[]])) as Data
}
