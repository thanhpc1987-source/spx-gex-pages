import {causalAtr,confirmedPricePivots} from './geometry.mjs?v=20261129-wedge1';

export const PRICE_WEDGE_DEFAULTS=Object.freeze({minBars:16,windows:[16,24,32,48,64,80],minCompression:.20,maxCompression:.80,minInside:.90,touchAtr:.35,breakAtr:.25,keep:40});
const finite=Number.isFinite;
const clamp=(value,low,high)=>Math.max(low,Math.min(high,value));
const valueAt=(line,index)=>line.intercept+line.slope*index;
function fit(points){
  const x=points.reduce((sum,p)=>sum+p.index,0)/points.length,y=points.reduce((sum,p)=>sum+p.value,0)/points.length;
  let xx=0,xy=0;for(const p of points){xx+=(p.index-x)**2;xy+=(p.index-x)*(p.value-y);}
  if(!xx)return null;const slope=xy/xx;return {slope,intercept:y-slope*x};
}
function coordinates(pattern){
  pattern.upperStart=valueAt(pattern.upper,pattern.startIndex);pattern.lowerStart=valueAt(pattern.lower,pattern.startIndex);
  pattern.upperEnd=valueAt(pattern.upper,pattern.endIndex);pattern.lowerEnd=valueAt(pattern.lower,pattern.endIndex);
  pattern.compression=1-(pattern.upperEnd-pattern.lowerEnd)/(pattern.upperStart-pattern.lowerStart);
  pattern.bars=pattern.endIndex-pattern.startIndex+1;return pattern;
}
function candidate(bars,pivots,atr,end,floor,config){
  const scale=atr[end];if(!(scale>0))return null;const candidates=[];
  for(const length of config.windows){
    const start=end-length+1;if(start<floor||length<config.minBars)continue;
    const anchors=pivots.filter(p=>p.index>=start&&p.index<=end&&p.confirmedIndex<=end);
    const highs=anchors.filter(p=>p.type==='high'),lows=anchors.filter(p=>p.type==='low');
    if(highs.length<2||lows.length<2||highs.at(-1).index-highs[0].index<6||lows.at(-1).index-lows[0].index<6)continue;
    const upper=fit(highs),lower=fit(lows);if(!upper||!lower||upper.slope>=lower.slope)continue;
    // Move the fits outward to enclose the confirmed pivot extremes.
    upper.intercept+=Math.max(0,...highs.map(p=>p.value-valueAt(upper,p.index)));
    lower.intercept+=Math.min(0,...lows.map(p=>p.value-valueAt(lower,p.index)));
    const width0=valueAt(upper,start)-valueAt(lower,start),width1=valueAt(upper,end)-valueAt(lower,end),compression=1-width1/width0;
    if(!(width0>0)||width0>12*scale||width1<.65*scale||compression<config.minCompression||compression>config.maxCompression)continue;
    const tolerance=config.touchAtr*scale;
    const upperTouches=highs.filter(p=>Math.abs(p.value-valueAt(upper,p.index))<=tolerance),lowerTouches=lows.filter(p=>Math.abs(p.value-valueAt(lower,p.index))<=tolerance);
    if(upperTouches.length<2||lowerTouches.length<2)continue;
    const touches=[...upperTouches,...lowerTouches].sort((a,b)=>a.index-b.index||a.type.localeCompare(b.type));
    let switches=0;for(let i=1;i<touches.length;i++)if(touches[i].type!==touches[i-1].type&&touches[i].index!==touches[i-1].index)switches++;
    if(switches<3)continue;
    let inside=0,wicksInside=0;for(let i=start;i<=end;i++){
      const u=valueAt(upper,i)+.2*scale,l=valueAt(lower,i)-.2*scale;
      if(bars[i].c<=u&&bars[i].c>=l)inside++;
      if(bars[i].h<=u&&bars[i].l>=l)wicksInside++;
    }
    if(inside/length<config.minInside||wicksInside/length<.75)continue;
    const last=bars[end];if(last.c>valueAt(upper,end)+.1*scale||last.c<valueAt(lower,end)-.1*scale)continue;
    const kind=upper.slope>0&&lower.slope>0?'rising':upper.slope<0&&lower.slope<0?'falling':'converging';
    const score=inside/length+wicksInside/length+compression+Math.min(touches.length,8)/8;
    candidates.push({upper,lower,startIndex:start,endIndex:end,startTime:bars[start].t,endTime:last.t,formedIndex:end,formedTime:last.t,knownAt:last.t+config.step,formationBars:length,formationCompression:compression,upperTouches:upperTouches.length,lowerTouches:lowerTouches.length,inside:inside/length,kind,score,status:'inside',breakout:null});
  }
  return candidates.sort((a,b)=>b.score-a.score||b.formationBars-a.formationBars)[0]??null;
}

// Replay closed bars in chronological order. Rails are frozen when a wedge is
// first recognized; future candles can extend it or close it, never refit it.
export function detectPriceWedges(input,{step=900000,now=Date.now(),onState=null,...options}={}){
  if(!Array.isArray(input)||!finite(step)||step<=0||!finite(now))return {patterns:[],current:null,closedBars:0};
  const config={...PRICE_WEDGE_DEFAULTS,...options,step},patterns=[];
  config.minBars=clamp(Math.trunc(config.minBars)||16,16,160);
  config.windows=[...new Set(config.windows.filter(n=>Number.isInteger(n)&&n>=config.minBars&&n<=160))].sort((a,b)=>a-b);
  config.keep=clamp(Math.trunc(config.keep)||40,1,100);
  const segments=[];let segment=[],previousTime=null,closedBars=0;
  const flush=()=>{if(segment.length)segments.push(segment);segment=[];previousTime=null;};
  for(const bar of input){
    if(!bar||![bar.t,bar.h,bar.l,bar.c].every(finite)||bar.h<bar.l||bar.c<bar.l||bar.c>bar.h){flush();continue;}
    if(bar.t+step>now)continue;
    if(previousTime!==null&&bar.t-previousTime!==step)flush();
    segment.push(bar);previousTime=bar.t;closedBars++;
  }
  flush();
  for(let segmentIndex=0;segmentIndex<segments.length;segmentIndex++){
    const bars=segments[segmentIndex],atr=causalAtr(bars),pivots=confirmedPricePivots(bars,{atr,left:2,right:2,minProminenceAtr:.05});
    // Emit immutable, as-known snapshots for indicators; drawing objects may
    // continue to extend later. Snapshots become usable at the next bar open.
    const notify=(p,bar,index,scale)=>{
      if(typeof onState!=='function')return;
      onState({t:bar.t,knownAt:bar.t+step,status:p?.status??'none',id:p?.id??null,
        upper:p?valueAt(p.upper,index+1):null,lower:p?valueAt(p.lower,index+1):null,
        upperSlope:p?.upper.slope??0,lowerSlope:p?.lower.slope??0,
        width0:p?p.upperStart-p.lowerStart:null,atr:scale,
        formedTime:p?.formedTime??null,direction:p?.breakout?.direction??0});
    };
    let active=null,searchFloor=0;
    for(let end=0;end<bars.length;end++){
      const bar=bars[end],scale=atr[end];
      if(active){
        const u=valueAt(active.upper,end),l=valueAt(active.lower,end);
        if(u-l<.4*scale||end-active.startIndex>=160){active.status='expired';notify(active,bar,end,scale);active=null;searchFloor=end+1;continue;}
        const direction=bar.c>u+config.breakAtr*scale?1:bar.c<l-config.breakAtr*scale?-1:0;
        if(direction){
          active.status=direction>0?'break-up':'break-down';active.breakout={t:bar.t,price:bar.c,direction,knownAt:bar.t+step};
          notify(active,bar,end,scale);
          active=null;searchFloor=end+1;
        }else{active.endIndex=end;active.endTime=bar.t;coordinates(active);notify(active,bar,end,scale);}
        continue;
      }
      if(end-searchFloor+1<config.minBars){notify(null,bar,end,scale);continue;}
      const found=candidate(bars,pivots,atr,end,searchFloor,config);
      if(found){active=coordinates({...found,id:'wedge:'+found.startTime+':'+found.formedTime});patterns.push(active);}
      notify(active,bar,end,scale);
    }
    if(active&&segmentIndex<segments.length-1)active.status='gap';
  }
  const selected=patterns.slice(-config.keep),current=selected.at(-1)?.status==='inside'?selected.at(-1):null;
  return {patterns:selected,current,closedBars};
}
