import {isUsMarketTradingDay} from './market-calendar.mjs';
export function isGexRth(now){
 const p=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(new Date(now)).map(x=>[x.type,x.value]));
 const minute=+p.hour*60+ +p.minute;
 return isUsMarketTradingDay(p.year+'-'+p.month+'-'+p.day)&&minute>=570&&minute<960;
}
export function createSlGexRefresh({token,notify,fetcher=fetch,now=Date.now()}){
 const seen=new Set(),queue=new Map();let pending=false,lastRequest=-Infinity,lastAttempt=-Infinity;
 return async event=>{
  const time=now();
  if(!isGexRth(time)){queue.clear();return;}
  for(const e of (Array.isArray(event)?event:[event])){
   if(e?.observed&&Number.isFinite(e.time)&&time-e.time>=0&&time-e.time<900000){
    const id=[e.zoneId,e.time].join('|');
    if(!seen.has(id)){seen.add(id);queue.set(id,e);}
   }
  }
  for(const [id,e] of queue)if(time-e.time>=900000)queue.delete(id);
  if(!queue.size||pending)return;
  const credential=(token()??'').trim();
  if(!credential){notify('Cần kết nối GitHub để tự cập nhật GEX theo SL / wall / lệch giá.');return;}
  if(time-lastRequest<600000||time-lastAttempt<60000)return;
  const batch=[...queue.entries()],reason=batch.some(([,e])=>e.reason==='market-event')?'market-event':'sl-break';
  pending=true;lastAttempt=time;
  try{
   const r=await fetcher('https://api.github.com/repos/trongdatfx-hash/D-github-thanh/actions/workflows/tradytics-gex.yml/dispatches',{method:'POST',headers:{Accept:'application/vnd.github+json',Authorization:'Bearer '+credential,'Content-Type':'application/json'},body:JSON.stringify({ref:'main',inputs:{reason}}),signal:AbortSignal.timeout(15000)});
   if(!r.ok)throw Error('GitHub HTTP '+r.status);
   lastRequest=time;for(const [id] of batch)queue.delete(id);
   notify(batch.map(([,e])=>e.label).join(' + ')+' · đã yêu cầu GEX 5DTE mới; các lần tiếp theo cách ≥10 phút.');
  }catch(e){notify('Chưa kích hoạt được GEX: '+e.message+' · kiểm tra quyền Actions của token; sẽ thử lại.');}
  finally{pending=false;}
 };
}
