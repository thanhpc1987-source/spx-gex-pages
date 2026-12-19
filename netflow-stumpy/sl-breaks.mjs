import {h1AccumulatedStops} from './stop-loss-h1.mjs?v=20261114-slh1b';
import {stopLossZones} from './stop-loss-zones.mjs?v=20261120-clean1';
const finite=Number.isFinite;
export const stopZoneId=z=>z&&[z.kind,z.source??'pivot',z.start,z.low,z.high].join('|');
export function stopBreakEvent(zone,bar,{closeOnly=false,provisional=false}={}){
  if(!zone||!finite(zone.level)||!finite(bar?.t)||bar.sourceComplete===false)return null;
  const value=closeOnly?bar.c:zone.kind==='support'?bar.l:bar.h;
  if(!finite(value)||(zone.kind==='support'?value>=zone.level:value<=zone.level))return null;
  return {kind:zone.kind,label:zone.kind==='support'?'SL BUY':'SL SELL',direction:zone.kind==='support'?-1:1,
    time:bar.t,level:zone.level,zoneId:stopZoneId(zone),knownAt:zone.knownAt,provisional};
}
export function latestStopBreaks(events,now=Infinity,step=900000){
  const unique=new Map();
  for(const event of events){
    if(!event||!finite(event.time)||!finite(event.level)||!['support','resistance'].includes(event.kind))continue;
    const key=event.kind+'|'+event.time,old=unique.get(key);
    if(!old||event.observed||!old.observed)unique.set(key,{...event,provisional:Boolean(event.provisional)&&event.time+step>now});
  }
  return [...unique.values()].sort((a,b)=>a.time-b.time||a.kind.localeCompare(b.kind)).slice(-2);
}

// Replay only levels formed from the prefix BEFORE the crossing candle. The
// rolling window bounds worker cost; historical manual lock choices are unknown.
export function replayStopBreaks({price=[],records=[],oiSamples=[],h1Colors=[],volume=[],now=Infinity,step=900000,lookback=256,resolveZones}={}){
  const bars=price.filter(b=>b.t+step<=now&&b.sourceComplete!==false),events=[],spent=new Set();let armed={},previous=null;
  const resolve=resolveZones??((prefix,asOf)=>{
    const accumulated=h1AccumulatedStops({price:prefix,records,now:asOf});
    const fallback=accumulated.support&&accumulated.resistance?{}:stopLossZones({price:prefix,
      oiSamples:oiSamples.filter(x=>x.timestamp<=asOf),h1CandleColors:h1Colors.filter(x=>!x.preview&&x.blockEnd<asOf),
      volume:volume.filter(x=>x.t<asOf)},step);
    return {support:accumulated.support??fallback.support,resistance:accumulated.resistance??fallback.resistance};
  });
  for(let i=Math.max(0,bars.length-lookback);i<bars.length;i++){
    const bar=bars[i];
    if(previous!==null&&bar.t-previous!==step)armed={};
    for(const kind of ['support','resistance']){
      const zone=armed[kind],event=zone?.knownAt<=bar.t?stopBreakEvent(zone,bar):null;
      if(event){events.push(event);spent.add(event.zoneId);delete armed[kind];}
    }
    const zones=resolve(bars.slice(Math.max(0,i-1023),i+1),bar.t+step);
    for(const kind of ['support','resistance']){
      const zone=zones[kind];
      if(zone&&finite(zone.level)&&!spent.has(stopZoneId({...zone,kind})))armed[kind]={...zone,kind,knownAt:bar.t+step};
    }
    previous=bar.t;
  }
  return {events:latestStopBreaks(events,now,step),lastTime:bars.at(-1)?.t??null};
}
