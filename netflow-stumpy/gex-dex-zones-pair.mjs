const finite=Number.isFinite;
const nyDate=new Intl.DateTimeFormat('en-CA',{timeZone:'America/New_York',year:'numeric',month:'2-digit',day:'2-digit'});

function median(values){
  const sorted=values.filter(value=>finite(value)&&value>0).sort((a,b)=>a-b);
  return sorted[Math.floor(sorted.length/2)];
}

function makeMapping(series,reference){
  const ratio=reference/series.sourceSpot;
  return {target:reference,referenceTime:Date.parse(series.snapshotAt),ratio,offset:0};
}

// Give the same percentage move from each underlying's spot the same SPY price.
export function pairedGexMappings(pair){
  const spx=pair?.spx0dte,spy=pair?.spy0dte;
  const leftTime=Date.parse(spx?.snapshotAt),rightTime=Date.parse(spy?.snapshotAt);
  const sameSession=finite(leftTime)&&finite(rightTime)&&nyDate.format(leftTime)===nyDate.format(rightTime);
  return {
    SPX:spx?makeMapping(spx,sameSession?spy.mappedSpot:spx.mappedSpot):null,
    SPY:spy?makeMapping(spy,spy.mappedSpot):null
  };
}

function strikeProfile(profile,spot){
  const {symbol,mapping,rows}=profile;
  if(!mapping||!finite(mapping.referenceTime)||!(mapping.ratio>0)||!(mapping.target>0))return null;
  const nearby=rows.flatMap(({strike,net})=>{
    const price=strike*mapping.ratio+mapping.offset;
    return finite(net)&&Math.abs(price/spot-1)<=.045?[{price,magnitude:Math.abs(net)}]:[];
  }).sort((a,b)=>a.price-b.price);
  const peak=nearby.reduce((max,row)=>Math.max(max,row.magnitude),0);
  if(!peak)return null;
  const gap=median(nearby.slice(1).map((row,i)=>row.price-nearby[i].price));
  const levels=nearby.filter(row=>row.magnitude>=.18*peak&&Math.abs(row.price/spot-1)<=.04)
    .map(row=>({price:row.price,strength:row.magnitude/peak}));
  return {symbol,mapping,gap,levels};
}

function selectPairs(left,right,distance){
  if(!left||!right)return [];
  const candidates=[];
  let first=0;
  for(const a of left.levels){
    while(first<right.levels.length&&right.levels[first].price<a.price-distance)first++;
    for(let i=first;i<right.levels.length&&right.levels[i].price<=a.price+distance;i++){
      const b=right.levels[i],gap=Math.abs(a.price-b.price),strength=a.strength+b.strength;
      candidates.push({a,b,gap,strength});
    }
  }
  candidates.sort((x,y)=>y.strength-x.strength||x.gap-y.gap);
  const used=new Set(),pairs=[];
  for(const {a,b,gap,strength} of candidates){
    if(used.has(a)||used.has(b))continue;
    used.add(a);used.add(b);
    pairs.push({a,b,center:(a.price*a.strength+b.price*b.strength)/strength,spread:gap/2,
      score:strength/2,source:'SPX+SPY',referenceTime:Math.max(left.mapping.referenceTime,right.mapping.referenceTime)});
  }
  return pairs;
}

export function pairedGexZones({profiles=[],spot,bars=[],step,now=Date.now(),maxPerSide=3}={}){
  if(!(spot>0)||!finite(spot))return [];
  const valid=profiles.map(profile=>strikeProfile(profile,spot)).filter(Boolean);
  if(!valid.length)return [];
  // A restored or delayed profile may belong to a different session. Only match same-session strikes.
  const latest=valid.reduce((time,profile)=>Math.max(time,profile.mapping.referenceTime),0);
  const current=valid.filter(profile=>nyDate.format(profile.mapping.referenceTime)===nyDate.format(latest));
  const reference=current.find(profile=>profile.symbol==='SPY')?.mapping.target??current[0].mapping.target;
  const gap=Math.min(spot*.003,median(current.map(profile=>profile.gap))??spot*.001);
  const closed=bars.filter(bar=>finite(bar.t)&&finite(bar.c)&&(!finite(step)||bar.t+step<=now));
  const recent=closed.slice(-15);
  const ranges=recent.map((bar,i)=>Math.max(bar.h-bar.l,i?Math.abs(bar.h-recent[i-1].c):0,i?Math.abs(bar.l-recent[i-1].c):0)).filter(finite);
  const atr=ranges.length>=5?ranges.reduce((sum,value)=>sum+value,0)/ranges.length:spot*.004;
  const tolerance=Math.min(spot*.002,Math.max(gap*.65,atr*.25,spot*.0004));
  const halfWidth=Math.min(spot*.002,Math.max(gap*.55,atr*.12,spot*.00035));
  const spacing=Math.max(2*halfWidth,gap*1.35,atr*.22,spot*.001);
  const buffer=Math.max(atr*.04,gap*.15,spot*.00015);
  const pairs=selectPairs(current.find(profile=>profile.symbol==='SPX'),current.find(profile=>profile.symbol==='SPY'),tolerance);
  const matched=new Set(pairs.flatMap(({a,b})=>[a,b]));
  const singles=current.flatMap(({symbol,mapping,levels})=>levels.filter(level=>!matched.has(level)).map(level=>({
    center:level.price,spread:0,score:level.strength/current.length,source:symbol,referenceTime:mapping.referenceTime
  }))).sort((a,b)=>b.score-a.score);
  const selected=[],counts={support:0,resistance:0};
  for(const {center,spread,score,source,referenceTime} of [...pairs,...singles]){
    const kind=center<reference?'support':'resistance';
    if(counts[kind]>=maxPerSide)continue;
    const width=Math.max(halfWidth,spread+buffer);
    if(selected.some(zone=>Math.abs(zone.center-center)<Math.max(zone.kind===kind?spacing:0,width+(zone.high-zone.center))))continue;
    counts[kind]++;
    selected.push({center,low:center-width,high:center+width,score,source,kind,referenceTime});
  }
  const lastClosed=closed.at(-1),forming=bars.at(-1);
  const firstReference=selected.reduce((time,zone)=>Math.min(time,zone.referenceTime),Infinity);
  const start=closed.findIndex(bar=>bar.t+(step??0)>=firstReference);
  const statusBars=start<0?[]:closed.slice(Math.max(0,start-1));
  return selected.map(zone=>{
    let breakDirection=0,previous=null;
    for(const bar of statusBars){
      if(bar.t+(step??0)>=zone.referenceTime&&previous&&(!finite(step)||bar.t-previous.t===step)){
        if(previous.c<=zone.high+buffer&&bar.c>zone.high+buffer)breakDirection=1;
        else if(previous.c>=zone.low-buffer&&bar.c<zone.low-buffer)breakDirection=-1;
      }
      previous=bar;
    }
    const broken=breakDirection>0?lastClosed?.c>zone.high+buffer:breakDirection<0&&lastClosed?.c<zone.low-buffer;
    const watching=forming&&finite(step)&&forming.t+step>now&&forming.h>=zone.low-buffer&&forming.l<=zone.high+buffer;
    const retesting=lastClosed?.c>=zone.low-buffer&&lastClosed?.c<=zone.high+buffer;
    return {...zone,status:watching?'watch':broken?'broken':retesting?'watch':'active',breakDirection};
  });
}
