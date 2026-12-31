import {analyzeTrendSource,computeStudies} from './studies-core.mjs?v=20261231-h1-label1';
import {loadPersistentHistory} from './history-store.mjs?v=20261029-price-delta1';
import {load} from './data.mjs?v=20261220-chart-perf1';
let serial=0,trend=null,trendKey='',historyPending=null,m15Cache=null,m15Pending=null;
async function m15Source(days){
  if(!m15Pending)m15Pending=load('15m',days,{previous:m15Cache,storage:null,signal:AbortSignal.timeout(18000)}).then(data=>{m15Cache=data;return data;}).finally(()=>{m15Pending=null;});
  return m15Pending;
}
function historyTask(){
  if(!historyPending)historyPending=loadPersistentHistory({days:365}).finally(()=>{historyPending=null;});
  return historyPending;
}
self.onmessage=async({data})=>{
  if(data.type==='prefetch'){
    try{const history=await historyTask();self.postMessage({type:'history-ready',archive:history.manifest});}
    catch{self.postMessage({type:'history-ready',archive:null});}
    return;
  }
  const token=++serial,started=performance.now();
  try{
    const needsM15=data.symbol==='SPYUSDT'&&data.interval==='1h'&&!data.raw.historical&&!data.raw.partial;
    const [history,liveM15]=await Promise.all([historyTask().catch(()=>null),needsM15?m15Source(data.raw.days).catch(()=>m15Cache):null]);
    if(token!==serial)return;
    const rawM15=data.raw.interval==='15m'?data.raw:liveM15;
    const source=history?{...history,SPYUSDT:merge(history.SPYUSDT,rawM15?.SPYUSDT??[]),QQQUSDT:merge(history.QQQUSDT,rawM15?.QQQUSDT??[])}:rawM15;
    if(source){
      const stamp=['SPYUSDT','QQQUSDT'].map(s=>{const a=source[s].filter(r=>r.end<data.now);return `${a[0]?.t}:${a.at(-1)?.t}:${a.length}`;}).join('|')+'|'+JSON.stringify(history?.manifest??null)+'|'+(data.sourceKey??'');
      if(stamp!==trendKey){trend=analyzeTrendSource(source,data.now);trendKey=stamp;}
    }else{trend=null;trendKey='';}
    const result=computeStudies({...data,trend,onH1Ready:(h1CandleColors,h1H4CandleColors,h1ReadoutColors)=>{if(token===serial)self.postMessage({key:data.key,partial:'h1',result:{h1CandleColors,h1H4CandleColors,h1ReadoutColors},archive:history?.manifest??null});}});
    if(token===serial)self.postMessage({key:data.key,result,archive:history?.manifest??null,computeMs:performance.now()-started});
  }catch(error){if(token===serial)self.postMessage({key:data.key,error:error.message});}
};
function merge(a=[],b=[]){const map=new Map(a.map(r=>[r.t,r]));for(const row of b)map.set(row.t,row);return [...map.values()].sort((x,y)=>x.t-y.t);}




