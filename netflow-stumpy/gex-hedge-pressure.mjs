import {ny,tradingDay,closeMinute,stamp} from './rth-structure.mjs';
export const HEDGE_MODES=['gex','hedge','sensitivity'];
export const SHOCK_PCT=.1;
const finite=Number.isFinite;
export const modeName=mode=>({gex:'GEX',hedge:'Hedge Pressure',sensitivity:'Gamma Sensitivity'}[mode]??'GEX');
const vn=new Intl.DateTimeFormat('vi-VN',{timeZone:'Asia/Ho_Chi_Minh',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
const vnSec=new Intl.DateTimeFormat('vi-VN',{timeZone:'Asia/Ho_Chi_Minh',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
const vnFull=new Intl.DateTimeFormat('vi-VN',{timeZone:'Asia/Ho_Chi_Minh',day:'2-digit',month:'2-digit',year:'numeric',hour:'2-digit',minute:'2-digit',second:'2-digit',hourCycle:'h23'});
const nf=new Intl.NumberFormat('en-US',{maximumFractionDigits:2});
export const dollars=value=>!finite(value)?'—':(value<0?'−':value>0?'+':'')+(Math.abs(value)>=1e9?nf.format(Math.abs(value)/1e9)+'B':Math.abs(value)>=1e6?nf.format(Math.abs(value)/1e6)+'M':Math.abs(value)>=1e3?nf.format(Math.abs(value)/1e3)+'K':nf.format(Math.abs(value)))+'$';
const pct=x=>!finite(x)?'—':(x>0?'+':'')+x.toFixed(3)+'%';
const M15=900000;
export function sameHedgeSession(series,now=Date.now()){
  const at=Date.parse(series?.snapshotAt);
  return finite(at)&&at<=now+5000&&ny(at).day===ny(now).day;
}
const GEX_FRESH_MS=30*60000;
const sessionCache=new Map();
function sessionAt(now,day=ny(now).day){
  let session=sessionCache.get(day);
  if(!session){const open=stamp(day,570),close=stamp(day,closeMinute(day));session={day,open,close,trading:tradingDay(day)};if(sessionCache.size>=12)sessionCache.delete(sessionCache.keys().next().value);sessionCache.set(day,session);}
  return {...session,inRth:session.trading&&now>=session.open&&now<session.close};
}
// One lookup per source session and chart update. Never apply current-session price to expired 0DTE.
export function hedgePriceReference(state,now=Date.now(),day=ny(now).day){
  const session=sessionAt(now,day),bars=state.hedgeBars??(state.step===M15?state.bars:[])??[],last=bars.at(-1);
  let bar=null;
  if(session.trading&&now>=session.open)for(let i=bars.length-1;i>=0;i--){
    const b=bars[i];if(!finite(b?.t))continue;
    if(b.t<session.open)break;
    if(b.t>=session.close||b.t>now||!(finite(b.o)&&b.o>0&&finite(b.c)&&b.c>0))continue;
    bar=b;break;
  }
  const current=session.inRth&&bar===last&&bar?.t===Math.floor(now/M15)*M15;
  const received=state.hedgeUpdatedAt;
  const updatedAt=day===ny(now).day&&bar&&bar===last&&finite(received)&&received>=bar.t&&received<=now+5000?received:null;
  const priceLive=Boolean(current&&(state.hedgeLive??(state.step===M15&&state.live))&&finite(updatedAt)&&now-updatedAt<15000);
  const priceStatus=day!==ny(now).day?'M15 PHIÊN CŨ':!session.inRth?'NGOÀI RTH':!current?'CHỜ NẾN M15':priceLive?'GIÁ M15 LIVE':'GIÁ M15 CŨ';
  return {...session,barTime:bar?.t,barStamp:bar?vn.format(bar.t):null,updatedAt,updateStamp:finite(updatedAt)?vnSec.format(updatedAt):null,updateFull:finite(updatedAt)?vnFull.format(updatedAt):null,move:bar?100*(bar.c/bar.o-1):null,priceLive,priceStatus};
}
export function hedgeReference(series,state,held=false,now=Date.now(),mode='hedge'){
  const at=Date.parse(series?.snapshotAt);
  if(!finite(at)||at>now+5000)return {at,live:false,status:'CHỜ NGUỒN',move:null};
  const day=ny(at).day,currentSession=sessionAt(now),currentDay=currentSession.day===day;
  let session=currentSession;
  if(mode==='hedge'){
    const refs=state.hedgePriceRefs;
    session=refs?.get(day)??hedgePriceReference(state,now,day);
    refs?.set(day,session);
  }
  const sourceFresh=!held&&!series.delayed&&!series.sourceSpotFallback&&currentDay&&now-at<=GEX_FRESH_MS;
  const sourceStatus=held?'BẢN LƯU':!currentDay?'GEX PHIÊN CŨ':series.delayed?'GEX TRỄ':series.sourceSpotFallback?'TRỤC ƯỚC TÍNH':!sourceFresh?'GEX CŨ':'GEX MỚI';
  const base={at,day,stamp:vn.format(at),stampFull:vnFull.format(at),sourceFresh,sourceStatus,spotEstimated:Boolean(series.sourceSpotFallback)};
  if(mode==='sensitivity')return {...base,live:sourceFresh,status:sourceFresh?(currentSession.inRth?'GEX MỚI · RTH':'GEX MỚI'):sourceStatus+' · TC',move:null};
  const {barTime,barStamp,updatedAt,updateStamp,updateFull,move,priceLive,priceStatus}=session,live=sourceFresh&&priceLive;
  const status=live?'LIVE ƯỚC TÍNH':sourceFresh?priceStatus+' · TC':sourceStatus+(priceLive?' · GIÁ LIVE':' · TC');
  return {...base,barTime,barStamp,updatedAt,updateStamp,updateFull,move,priceLive,priceStatus,live,status};
}
// Geometry and gamma totals depend only on source rows, mapping and selected range.
// Reuse them (and unchanged pressure values) instead of rebuilding all strikes on each chart update.
const geometryCache=new WeakMap();
function preparedSpectrum(series,mapping,rangePct){
  if(!Array.isArray(series.rows)||!(mapping.target>0))return null;
  let cache=geometryCache.get(series.rows);
  if(!cache){cache=new Map();geometryCache.set(series.rows,cache);}
  const key=[mapping.ratio,mapping.offset,mapping.target,series.spot,rangePct].join('|');
  if(cache.has(key))return cache.get(key);
  const rows=[];let net=0,peakIndex=-1,maxGamma=0;
  for(const r of series.rows){
    if(!finite(r?.strike)||!finite(r.net)||r.strike<=0)continue;
    const level=r.strike*mapping.ratio+mapping.offset;
    if(!(level>0&&finite(level)))continue;
    const relative=Math.abs(level/mapping.target-1);
    if(rangePct>0&&relative>rangePct/100)continue;
    rows.push({strike:r.strike,level,gamma:r.net,up:-SHOCK_PCT*r.net,down:SHOCK_PCT*r.net,pressure:null});
    net+=r.net;
    if(Math.abs(r.net)>maxGamma){maxGamma=Math.abs(r.net);peakIndex=rows.length-1;}
  }
  const prepared={rows,net,peakIndex,maxGamma,previousMove:null,previousRows:null};
  if(cache.size>=8)cache.delete(cache.keys().next().value);
  cache.set(key,prepared);return prepared;
}
export function hedgeSpectrum(series,mapping,state,rangePct,mode,held=false,now=Date.now()){
  if(!series||!mapping||!(mapping.ratio>0)||!finite(mapping.offset)||series.greek!=='gamma'||series.unit!=='usd_per_1pct_move'||!['hedge','sensitivity'].includes(mode))return null;
  const ref=hedgeReference(series,state,held,now,mode);
  if(!finite(ref.at)||ref.at>now+5000)return null;
  const model=preparedSpectrum(series,mapping,rangePct);
  if(!model)return null;
  const sensitivity=mode==='sensitivity',factor=sensitivity?-SHOCK_PCT:finite(ref.move)?-ref.move:null;
  let rows=[];
  if(sensitivity)rows=model.rows;
  else if(finite(factor)){
    if(model.previousRows===null||model.previousMove!==factor){
      model.previousMove=factor;model.previousRows=model.rows.map(r=>({...r,pressure:factor*r.gamma}));
    }
    rows=model.previousRows;
  }
  const max=finite(factor)?Math.abs(factor)*model.maxGamma:0,peak=max>0?rows[model.peakIndex]:null,total=rows.length&&finite(factor)?factor*model.net:null;
  return {symbol:series.symbol,ref,mode,rows,peak,max,total,rangePct,zero:rows.length>0&&max===0};
}
export function hedgeSummary(data){
  if(!data)return 'CHỜ GEX';
  const {symbol,ref,mode,peak,max,total,rangePct,zero}=data;
  const scope=rangePct?'±'+rangePct+'%':'toàn phổ';
  const details=mode==='hedge'?'Δ thân M15 '+pct(ref.move)+(ref.barStamp?' · M15 '+ref.barStamp+' VN':'')+(ref.updateFull?' · cập nhật giá '+ref.updateFull+' VN':'')+' · '+(ref.priceStatus??'CHỜ NẾN M15')+' · tổng '+dollars(total)+' USD': 'Giá ↑0,1%: '+dollars(total)+' USD · ↓0,1%: '+dollars(finite(total)?-total:null)+' USD';
  return symbol+' · '+ref.status+' · GEX '+(ref.stampFull??ref.stamp??'—')+' VN · '+details+' · '+scope+' · '+(peak&&max>0?'MAX |H| K '+nf.format(peak.strike)+' / '+nf.format(peak.level)+' chart · '+dollars(max).replace(/^\+/,'')+' USD':zero?'H = 0':'chưa có độ nhạy')+(ref.spotEstimated?' · trục ước tính':'');
}
const buy='#39e0ad',sell='#ff7183',muted='#94a3b8';
function barColor(v){return v>0?buy:v<0?sell:muted;}
export function drawHedge({context:ctx,mediaSize:{height},layout,data,priceToY}){
  if(!layout||!data||!(height>0)||!(layout.half>0))return;
  const {x,half,font,rowPixels,mobile}=layout,{symbol,mode,ref,rows,peak,max,zero}=data;
  const sensitivity=mode==='sensitivity';
  const header=Math.min(height,Math.max(40,font*4+8)),width=half*2+6;
  ctx.save();ctx.beginPath();ctx.rect(x-half-3,0,width,height);ctx.clip();
  ctx.fillStyle='rgba(5,14,27,.36)';ctx.fillRect(x-half-3,0,width,height);
  ctx.strokeStyle='#7a8ca5';ctx.lineWidth=1;ctx.beginPath();ctx.moveTo(x,header);ctx.lineTo(x,height);ctx.stroke();
  const visible=new Map();
  for(const r of rows){
    const y=priceToY(r.level);
    if(!finite(y)||y<header||y>=height)continue;
    const v=sensitivity?r.up:r.pressure,amp=Math.abs(v);
    if(!(amp>0))continue;
    const key=Math.floor(y/rowPixels)+(sensitivity?':both':v>0?':buy':':sell');
    const old=visible.get(key);if(!old||amp>old.amp)visible.set(key,{r,y,amp});
  }
  for(const {r,y,amp} of visible.values()){
    const length=Math.max(1.5,half*amp/Math.max(amp,max)),h=mobile?3:4;
    if(sensitivity){
      ctx.fillStyle=barColor(r.down);ctx.fillRect(x-length,y-h/2,length,h);
      ctx.fillStyle=barColor(r.up);ctx.fillRect(x,y-h/2,length,h);
    }else{
      ctx.fillStyle=barColor(r.pressure);ctx.fillRect(r.pressure>0?x-length:x,y-h/2,length,h);
    }
  }
  const py=peak&&max>0?priceToY(peak.level):null;
  if(finite(py)&&py>=header&&py<height){
    ctx.strokeStyle='#f6c85f';ctx.lineWidth=1;ctx.strokeRect(x-half-.5,py-4,half*2+1,8);
  }
  ctx.fillStyle='rgba(8,18,32,.96)';ctx.fillRect(x-half-3,0,width,header);
  ctx.textAlign='center';ctx.textBaseline='top';
  const line=(str,n,color='#dbe6ee',bold=false)=>{ctx.font=(bold?'600 ':'')+Math.max(8,font-1)+'px system-ui';ctx.fillStyle=color;ctx.fillText(str,x,3+n*font,Math.max(1,width-6));};
  // Compact header: detailed source/price times and MAX stay in hedgeSummary.
  const shortStatus=ref.live?(sensitivity?'MỚI':'LIVE'):!ref.stamp?'CHỜ':
    ref.sourceStatus==='BẢN LƯU'?'LƯU':ref.spotEstimated?'TRỤC TC':
      ref.sourceStatus==='GEX TRỄ'?'TRỄ':ref.sourceFresh?'TC':'CŨ';
  line(symbol+' · '+(sensitivity?'G-SENS 0DTE':'HEDGE 0DTE')+' · '+shortStatus,0,ref.live?'#9dddc9':'#ffb45b',true);
  line('GEX '+(ref.stamp??'—')+' VN',1,'#afc6dc');
  line(sensitivity?'↓0,1%        ↑0,1%':'Δ M15 '+pct(ref.move),2);
  ctx.font='600 '+Math.max(8,font-1)+'px system-ui';
  ctx.fillStyle=buy;ctx.fillText(sensitivity?'Xanh: MUA':'← MUA',x-half/2,3+3*font,Math.max(1,half-2));
  ctx.fillStyle=sell;ctx.fillText(sensitivity?'Đỏ: BÁN':'BÁN →',x+half/2,3+3*font,Math.max(1,half-2));
  ctx.restore();
}

