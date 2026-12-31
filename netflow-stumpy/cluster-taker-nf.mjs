// Display-only accumulation: raw COMPOSITE net remains unchanged for studies.
export function clusterTakerNf(bars,flowByTime,spyVByTime,step,now,weights=null){
  if(!(step>0)||!Number.isFinite(now))return [];
  let total=0,phase=0,lastTime=null;
  return bars.map(bar=>{
    const point={time:bar.t/1000};
    const net=flowByTime.get(bar.t)?.net,spyV=spyVByTime.get(bar.t)?.adjusted;
    const sign=Number.isFinite(spyV)?Math.sign(spyV):0;
    if(!Number.isFinite(bar.end)||bar.t>now||!Number.isFinite(net)||!sign){
      total=0;phase=0;lastTime=null;return point;
    }
    if(sign!==phase||lastTime!==bar.t-step)total=0;
    const weight=weights?.get(bar.t)?.weight;
    total+=net*(Number.isFinite(weight)?weight:1);phase=sign;lastTime=bar.t;
    return {...point,value:total,color:total>0?'#08e8a9':total<0?'#ff4163':'#68778a'};
  });
}

// Display-only position-expansion factor. Exact candle boundaries, contracts,
// and 20 prior closed contiguous deltas; never include current candle in P50.
export function nfOiWeights(bars,oiByTime,step,now,liveSample=null){
  const result=new Map();
  if(!(step>0)||!Number.isFinite(now))return result;
  const oi=t=>{const v=oiByTime?.get(t)?.oi;return Number.isFinite(v)&&v>0?v:null;};
  const closedDelta=t=>{
    if(t+step>now)return null;
    const cur=oi(t),prev=oi(t-step);
    return cur!==null&&prev!==null?cur-prev:null;
  };
  for(const b of bars??[]){
    const t=b.t;
    if(!Number.isFinite(t)||t>now)continue;
    const live=t+step>now;
    const prev=oi(t-step);
    const fresh=live&&liveSample&&Number.isFinite(liveSample.time)&&Number.isFinite(liveSample.oi)&&liveSample.oi>0&&liveSample.time>=t&&liveSample.time<t+step&&liveSample.time<=now+5000&&now-liveSample.time<=15000;
    const delta=live?(fresh&&prev!==null?liveSample.oi-prev:null):closedDelta(t);
    const base=[];
    for(let j=1;j<=20;j++){
      const d=closedDelta(t-j*step);
      if(d===null)break;
      base.push(Math.abs(d));
    }
    base.sort((a,b)=>a-b);
    const median=base.length===20?(base[9]+base[10])/2:null;
    const ready=delta!==null&&median!==null&&median>0;
    const weight=ready?1+.5*Math.tanh(delta/median):1;
    const reason=ready?(live?'LIVE':'ĐÓNG'):delta===null?'THIẾU OI':median===null?'CHỜ 20 NẾN':'NỀN OI 0';
    result.set(t,{weight,delta,median,ready,reason});
  }
  return result;
}
