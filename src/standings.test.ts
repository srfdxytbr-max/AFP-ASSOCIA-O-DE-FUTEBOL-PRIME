import assert from 'node:assert'
import {standings,Match} from './standings.ts'
const m=(home_id:number,away_id:number,h:number,a:number,status='finalizada'):Match=>({id:0,competition_id:1,round:1,home_id,away_id,kickoff:null,home_goals:h,away_goals:a,status})
let r=standings([1,2],[m(1,2,0,2)])
assert.deepEqual([r[0].id,r[0].P,r[0].SG,r[1].D],[2,3,2,1])
assert.equal(standings([1,2],[m(1,2,5,0,'agendada')])[0].J,0)
// empate em P, V, SG e GP: vale o confronto direto
r=standings([1,2,3,4],[m(2,1,1,0),m(1,3,1,0),m(4,2,1,0)].concat(m(3,4,0,0)))
assert.ok(r.findIndex(x=>x.id===2)<r.findIndex(x=>x.id===1))
console.log('classificação: ok')
