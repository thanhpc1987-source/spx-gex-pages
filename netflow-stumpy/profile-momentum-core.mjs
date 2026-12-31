import {ny,closeMinute} from './rth-structure.mjs';
import {isUsMarketTradingDay} from './market-calendar.mjs';
export const DP_WINDOW=5,DP_AUTO_LIMIT=1,MAX_GEX_AGE=30*60000,MAX_HISTORY=240;
const finite=Number.isFinite,positive=n=>finite(n)&&n>0;
export function priorSession(day){
  if(!/^\d{4}-\d{2}-\d{2}$/.test(day??''))return null;
  for(let i=1;i<=15;i++){const d=new Date(Date.parse(day+'T12:00:00Z')-i*86400000).toISOString().slice(0,10);if(isUsMarketTradingDay(d))return d;}
  return null;
}
export function darkPlan(now=Date.now()){
  const {day,minute}=ny(now);return {day,source:priorSession(day),auto:isUsMarketTradingDay(day)&&minute>=480&&minute<closeMinute(day)};
}
export function cleanDark(raw){
  if(raw?.symbol!=='SPY'||!/^\d{4}-\d{2}-\d{2}$/.test(raw.date??'')||!isUsMarketTradingDay(raw.date)||!finite(raw.fetchedAt)||!Array.isArray(raw.bins)||!raw.bins.length||raw.bins.length>200)return null;
  const bins=raw.bins.map(x=>({price:x.price,low:x.low,high:x.high,volume:x.volume})).sort((a,b)=>a.low-b.low);
  if(bins.some((v,i)=>!positive(v.price)||!positive(v.low)||!positive(v.high)||v.high<=v.low||v.price<v.low||v.price>v.high||!positive(v.volume)||(i&&bins[i-1].high>v.low+1e-6)))return null;
  return {symbol:'SPY',date:raw.date,from:typeof raw.from==='string'?raw.from:null,fetchedAt:raw.fetchedAt,bins};
}
export function parseDark(body,date,now=Date.now()){
  const d=body?.data,meta=body?.meta??{};
  if(meta.to!==date||(meta.symbol&&meta.symbol!=='SPY')||body?.next_cursor||d?.next_cursor)throw Error('Dark Pool không đúng 5 phiên nguồn hoặc còn trang.');
  const rows=Array.isArray(d)?d:Array.isArray(d?.rows)&&Array.isArray(d?.columns)?d.rows.map(r=>Array.isArray(r)?Object.fromEntries(d.columns.map((k,i)=>[k,r[i]])):r):[];
  const result=cleanDark({symbol:'SPY',date,from:meta.from,fetchedAt:now,bins:rows.map(r=>({price:r.price,low:r.low,high:r.high,volume:r.notional_usd}))});
  if(!result)throw Error('Phổ Dark Pool thiếu dữ liệu hoặc vùng giá không hợp lệ.');
  return result;
}
export function momentumLayout(width,anchor,showDark){
  const mobile=width<600,margin=8,gap=10;
  // Keep a candle region even on phones when all three spectra are active.
  const minLeft=showDark?Math.floor(width*.28):margin;
  const dpWidth=showDark?Math.min(100,Math.max(44,Math.floor(width*.17))):0,join=showDark?8:0;
  const half=Math.max(5,Math.min(width*(mobile?.16:.15),mobile?46:92,(width-minLeft-margin-gap-dpWidth-join)/4));
  const total=4*half+gap+dpWidth+join;
  const start=Math.max(minLeft,Math.min(width-total-margin,(finite(anchor)?anchor:width-total)+12));
  const layout=x=>({x,half,mobile,rowPixels:mobile?3:2,font:mobile?10:12});
  const right=start+half*3+gap;
  return {left:layout(start+half),right:layout(right),dark:showDark?{left:right+half+join,width:dpWidth}:null};
}
function massPoints(profile,mapping){
  if(!profile||!mapping||!positive(mapping.ratio)||!positive(mapping.target)||!Array.isArray(profile.rows))return null;
  const pts=profile.rows.flatMap(r=>{
    const p=r.strike*mapping.ratio+(mapping.offset??0);
    return positive(p)&&finite(r.net)&&Math.abs(p/mapping.target-1)<=.06&&r.net!==0?[{p,m:Math.abs(r.net),sign:Math.sign(r.net)}]:[];
  });
  return pts.length?pts:null;
}
// Construct a reference only from the actual displayed spectra. Mixed GEX sessions
// are never combined. Dark Pool may be older for reference, but never for live.
export function inspectMomentumSources(pair,maps,dark,observedAt=Date.now()){
  const spx=pair?.spx0dte,spy=pair?.spy0dte,dp=cleanDark(dark);
  if(!spx||!spy||!dp)return {reason:'missing',missing:[!spx&&'SPX',!spy&&'SPY',!dp&&'DP'].filter(Boolean)};
  const leftAt=Date.parse(spx.snapshotAt),rightAt=Date.parse(spy.snapshotAt),{day,minute}=ny(observedAt);
  if(!finite(leftAt)||!finite(rightAt)||leftAt>observedAt||rightAt>observedAt||dp.fetchedAt>observedAt||dp.date>day)return {reason:'time'};
  const sourceDay=ny(leftAt).day;
  if(sourceDay!==ny(rightAt).day)return {reason:'mixed',leftAt,rightAt,dpDate:dp.date};
  const a=massPoints(spx,maps?.SPX),b=massPoints(spy,maps?.SPY);
  if(!a||!b)return {reason:'mapping',leftAt,rightAt,dpDate:dp.date};
  const bin=dp.bins.map(v=>({p:v.price,lo:v.low,hi:v.high,m:v.volume,sign:1}));
  const snapshot={version:1,day:sourceDay,observedAt,leftAt,rightAt,dpDate:dp.date,dpAt:dp.fetchedAt,
    id:[leftAt,rightAt,dp.date,dp.fetchedAt].join('|'),spx:a,spy:b,dp:bin};
  const live=isUsMarketTradingDay(day)&&minute>=570&&minute<closeMinute(day)&&sourceDay===day&&dp.date===priorSession(day)&&
     observedAt-leftAt<=MAX_GEX_AGE&&observedAt-rightAt<=MAX_GEX_AGE;
  const reason=live?'live':sourceDay!==day?'session':dp.date!==priorSession(day)?'dp-date':minute<570||minute>=closeMinute(day)||!isUsMarketTradingDay(day)?'outside':'age';
  return {reason,snapshot,leftAt,rightAt,dpDate:dp.date};
}
export function buildMomentumSnapshot(pair,maps,dark,observedAt=Date.now()){
  const r=inspectMomentumSources(pair,maps,dark,observedAt);
  return r.reason==='live'?r.snapshot:null;
}
// Only for a clearly marked, non-historical reference readout.
export function referenceMomentum(pair,maps,dark,price,now=Date.now()){
  const input=inspectMomentumSources(pair,maps,dark,now);
  return {...input,result:input.snapshot&&positive(price)?scoreFor(input.snapshot,price,.004):null};
}
export function validMomentum(s){
  return s?.version===1&&typeof s.id==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s.day??'')&&finite(s.observedAt)&&finite(s.leftAt)&&finite(s.rightAt)&&finite(s.dpAt)&&s.dpDate===priorSession(s.day)&&ny(s.observedAt).day===s.day&&[s.spx,s.spy,s.dp].every(rows=>Array.isArray(rows)&&rows.length>0&&rows.length<=2000&&rows.every(r=>positive(r.p)&&positive(r.m)&&[1,-1].includes(r.sign)));
}
export function mergeMomentum(history,snapshot){
  const items=(Array.isArray(history)?history:[]).filter(validMomentum);
  if(snapshot&&validMomentum(snapshot))items.push(snapshot);
  items.sort((a,b)=>a.observedAt-b.observedAt);
  const unique=new Map();for(const v of items)if(!unique.has(v.id))unique.set(v.id,v);
  return [...unique.values()].slice(-MAX_HISTORY);
}
// Positive gamma and dense dark-pool levels are modeled as attraction candidates.
// Negative GEX measures regime/instability, not a signed buy/sell flow.
function pressure(rows,price,bandwidth){
  const h=price*bandwidth,soft=price*.001;
  let numerator=0,weight=0,abs=0,neg=0;
  const peak=rows.reduce((m,z)=>Math.max(m,z.m),0);
  for(const z of rows){
    const d=finite(z.lo)&&finite(z.hi)?price<z.lo?z.lo-price:price>z.hi?z.hi-price:0:z.p-price;
    const w=z.m/peak*Math.exp(-.5*(d/h)**2);
    abs+=w;if(z.sign<0){neg+=w;continue;}
    weight+=w;numerator+=w*Math.tanh(d/soft);
  }
  // Data are present, but no appreciable nearby positive attraction is neutral,
  // not a missing source. Expose the weak component separately.
  return {score:weight>=.02?100*numerator/weight:0,negative:abs>.02?neg/abs:null,weak:weight<.02};
}
export function momentumScore(snapshot,price,asOf,bandwidth=.004){
  if(!validMomentum(snapshot)||!positive(price)||!finite(asOf)||asOf<snapshot.observedAt||ny(asOf).day!==snapshot.day||
     asOf-snapshot.leftAt>MAX_GEX_AGE||asOf-snapshot.rightAt>MAX_GEX_AGE||!positive(bandwidth))return null;
  return scoreFor(snapshot,price,bandwidth);
}
function scoreFor(snapshot,price,bandwidth){
  const a=pressure(snapshot.spx,price,bandwidth),b=pressure(snapshot.spy,price,bandwidth),d=pressure(snapshot.dp,price,bandwidth);
  const ratios=[a.negative,b.negative].filter(finite);
  return {score:.4*a.score+.4*b.score+.2*d.score,spx:a.score,spy:b.score,dp:d.score,negative:ratios.length?ratios.reduce((n,x)=>n+x,0)/ratios.length:null,weak:[a.weak&&'SPX',b.weak&&'SPY',d.weak&&'DP'].filter(Boolean)};
}
export function momentumSeries(history,bars,step,now){
  const archive=mergeMomentum(history,null),byDay=new Map();
  for(const s of archive){if(!byDay.has(s.day))byDay.set(s.day,[]);byDay.get(s.day).push(s);}
  const out={score:[],spx:[],spy:[],dp:[]};
  if(!archive.length)return out;
  const first=archive[0].observedAt-step;
  for(const b of (bars??[]).slice(-10000)){
    if(b.t<first)continue;
    if(!finite(b.t)||!positive(b.c)||!positive(step)||b.t>now)continue;
    const asOf=Math.min(b.t+step,now),day=ny(b.t).day,s=byDay.get(day)?.findLast(r=>r.observedAt<=asOf);
    const r=s&&asOf-s.leftAt<=MAX_GEX_AGE&&asOf-s.rightAt<=MAX_GEX_AGE?scoreFor(s,b.c,.004):null;
    const time=b.t/1000;
    for(const k of Object.keys(out))out[k].push(finite(r?.[k])?{time,value:r[k],...(k==='score'?{color:r[k]>=0?'#36e3b1':'#ff718e'}:{})}:{time});
  }
  return out;
}
