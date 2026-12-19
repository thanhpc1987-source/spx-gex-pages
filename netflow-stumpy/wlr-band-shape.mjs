// Display geometry only. Consumers of weightedPriceBands retain the original rows.
export const WLR_BAND_MODES=Object.freeze(['original','segments','zigzag']);
export const WLR_BAND_DEFAULTS=Object.freeze({toleranceATR:.20,confirmationBars:2,maxBars:96});
const finite=Number.isFinite;
const valid=r=>finite(r?.upper)&&finite(r?.lower)&&r.upper>=r.lower;

// ATR uses only candles preceding the band timestamp, including at the live tail.
export function priorBandAtr(bars,step,window=14){
  const out=new Map();let ranges=[],previous=null;
  for(const bar of bars){
    if(previous&&bar.t-previous.t!==step){ranges=[];previous=null;}
    out.set(bar.t,ranges.length===window?ranges.reduce((a,b)=>a+b,0)/window:null);
    if([bar.h,bar.l,bar.c].every(finite)){
      const tr=Math.max(bar.h-bar.l,previous?Math.abs(bar.h-previous.c):0,previous?Math.abs(bar.l-previous.c):0);
      ranges.push(tr);if(ranges.length>window)ranges.shift();previous=bar;
    }else{ranges=[];previous=null;}
  }
  return out;
}

function lineValue(a,b,t,field){return a[field]+(b[field]-a[field])*(t-a.t)/(b.t-a.t);}
function deviation(points,start,end,threshold){
  const a=points[start],b=points[end];let worst=0,side='';
  for(let j=start+1;j<end;j++)for(const field of ['upper','lower']){
    const error=points[j][field]-lineValue(a,b,points[j].t,field),ratio=Math.abs(error)/(typeof threshold==='function'?threshold(j):threshold);
    if(ratio>worst){worst=ratio;side=field+':'+Math.sign(error);}
  }
  return {breached:worst>1,side};
}

// Every emitted lock records when it became knowable. Both rails share endpoints:
// convex interpolation of two nonnegative widths cannot cross the rails.
export function shapeWlrBands(bands,{mode='segments',step,now=Infinity,atrByTime=new Map(),...options}={}){
  const opts={...WLR_BAND_DEFAULTS,...options};
  if(!WLR_BAND_MODES.includes(mode)||!finite(step)||step<=0||!(now===Infinity||finite(now))||
    !finite(opts.toleranceATR)||opts.toleranceATR<=0||!Number.isInteger(opts.confirmationBars)||opts.confirmationBars<1||
    !Number.isInteger(opts.maxBars)||opts.maxBars<4)throw Error('Invalid WLR band shape parameters');
  if(mode==='original')return {rows:bands.map(r=>({...r,previewUpper:null,previewLower:null})),segments:[]};
  const rows=bands.map(r=>({...r,upper:null,lower:null,previewUpper:null,previewLower:null})),segments=[];
  let previousTime=-Infinity,group=[];
  const process=()=>{
    if(!group.length)return;
    const points=group.map(index=>bands[index]);let anchor=0,breaches=0,lastGood=1,knownAt=-Infinity;
    let trackers={};
    const thresholdAt=index=>{
      const p=points[index],atr=atrByTime.get(p.t);
      // Warm-up/zero ATR fallback uses band width, never future samples.
      return Math.max(1e-9,opts.toleranceATR*(finite(atr)&&atr>0?atr:Math.max(p.upper-p.lower,1e-8)));
    };
    const reset=()=>{trackers=Object.fromEntries(['upper','lower'].map(field=>[field,{direction:0,extreme:anchor,count:0}]));breaches=0;lastGood=anchor+1;};
    reset();
    const paint=(start,end,preview)=>{
      const a=points[start],b=points[end];
      for(let j=start;j<=end;j++)for(const field of ['upper','lower']){
        rows[group[j]][preview?(field==='upper'?'previewUpper':'previewLower'):field]=start===end?a[field]:lineValue(a,b,points[j].t,field);
      }
    };
    for(let i=1;i<points.length;i++){
      const closed=points[i].t+step<=now;
      if(!closed)continue;
      let endpoint=null,reason=null;
      // Zigzag gets a wider geometric guard so long curved trends cannot turn
      // into a misleading chord many ATR away from the original boundary.
      const guard=mode==='zigzag'?4:1;
      const error=deviation(points,anchor,i,j=>thresholdAt(j)*guard);
      if(error.breached){
        breaches++;
        if(breaches>=opts.confirmationBars){endpoint=lastGood;reason='deviation';}
      }else{breaches=0;lastGood=i;}
      if(mode==='zigzag'&&endpoint===null){
        const candidates=[];
        for(const field of ['upper','lower']){
          const state=trackers[field],value=points[i][field],extreme=points[state.extreme][field];
          if(!state.direction){
            const move=value-points[anchor][field];
            if(Math.abs(move)>=thresholdAt(anchor)){state.direction=Math.sign(move);state.extreme=i;}
          }else if((value-extreme)*state.direction>0){state.extreme=i;state.count=0;}
          else if((extreme-value)*state.direction>=thresholdAt(state.extreme)){
            state.count++;
            if(state.count>=opts.confirmationBars&&state.extreme>anchor)candidates.push(state.extreme);
          }else state.count=0;
        }
        if(candidates.length){
          const candidate=Math.min(...candidates);
          if(!deviation(points,anchor,candidate,j=>thresholdAt(j)*guard).breached){endpoint=candidate;reason='reversal';}
        }
      }
      if(endpoint===null&&i-anchor>=opts.maxBars){endpoint=error.breached?lastGood:i;reason='length';}
      if(endpoint!==null){
        paint(anchor,endpoint,false);
        knownAt=Math.max(knownAt,points[i].t+step);
        segments.push({from:points[anchor].t,to:points[endpoint].t,confirmedAt:knownAt,reason,
          upperFrom:points[anchor].upper,upperTo:points[endpoint].upper,lowerFrom:points[anchor].lower,lowerTo:points[endpoint].lower});
        anchor=endpoint;reset();
        // Reprocess already observed bars after the new anchor without exposing future data.
        i=anchor;
      }
    }
    paint(anchor,points.length-1,true);
    group=[];
  };
  for(let i=0;i<bands.length;i++){
    const r=bands[i];
    if(!finite(r.t)||r.t<=previousTime)throw Error('WLR bands must be strictly chronological');
    if(r.t-previousTime!==step||!valid(r)){process();}
    previousTime=r.t;
    if(valid(r))group.push(i);
  }
  process();
  return {rows,segments};
}

// Whitespace at a missing timestamp prevents the chart drawing across data gaps.
export function wlrBandPlotData(rows,field,{preview=false,step,color=()=>undefined}={}){
  const key=preview?(field==='upper'?'previewUpper':'previewLower'):field,out=[];let previous=null;
  for(const row of rows){
    if(previous!==null&&row.t-previous>step)out.push({time:(previous+step)/1000});
    const point={time:row.t/1000};
    if(finite(row[key])){point.value=row[key];const shade=color(row);if(shade)point.color=shade;}
    out.push(point);previous=row.t;
  }
  return out;
}
