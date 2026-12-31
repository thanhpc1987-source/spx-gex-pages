import {ny,tradingDay,closeMinute} from './rth-structure.mjs';
export const HEDGE_MODES=['gex','hedge','sensitivity'];
export const SHOCK_PCT=.1;
const finite=Number.isFinite;
export const modeName=mode=>({gex:'GEX',hedge:'Hedge Pressure',sensitivity:'Gamma Sensitivity'}[mode]??'GEX');
const vn=new Intl.DateTimeFormat('vi-VN',{timeZone:'Asia/Ho_Chi_Minh',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
const nf=new Intl.NumberFormat('en-US',{maximumFractionDigits:2});
export const dollars=value=>!finite(value)?'—':(value<0?'−':value>0?'+':'')+(Math.abs(value)>=1e9?nf.format(Math.abs(value)/1e9)+'B':Math.abs(value)>=1e6?nf.format(Math.abs(value)/1e6)+'M':Math.abs(value)>=1e3?nf.format(Math.abs(value)/1e3)+'K':nf.format(Math.abs(value)))+'$';
const pct=x=>!finite(x)?'—':(x>0?'+':'')+x.toFixed(3)+'%';
const rth=t=>{const c=ny(t);return tradingDay(c.day)&&c.minute>=570&&c.minute<closeMinute(c.day);};
export function hedgeReference(series,state,held=false,now=Date.now(),mode='hedge'){
  const at=Date.parse(series?.snapshotAt);
  if(!finite(at)||at>now+5000)return {at,live:false,status:'CHỜ NGUỒN',move:null};
  const day=ny(at).day,currentDay=ny(now).day===day,inRth=rth(now),sourceFresh=!held&&currentDay&&now-at<=30*60000;
  const sourceStatus=held?'BẢN LƯU · TC':!currentDay?'PHIÊN CŨ · TC':!sourceFresh?'NGUỒN CŨ · TC':null;
  const base={at,day,stamp:vn.format(at),spotEstimated:Boolean(series.sourceSpotFallback)};
  // Sensitivity is an independent hypothetical shock evaluated at the GEX snapshot.
  if(mode==='sensitivity')return {...base,live:sourceFresh,status:sourceStatus??(inRth?'GEX MỚI · RTH':'GEX MỚI'),move:null};
  const step=900000,bars=state.hedgeBars??(state.step===step?state.bars:[])??[],last=bars.at(-1);
  const bar=bars.findLast(b=>finite(b.t)&&b.t<=now&&ny(b.t).day===day&&rth(b.t)&&finite(b.o)&&b.o>0&&finite(b.c)&&b.c>0);
  const current=currentDay&&inRth&&bar===last&&finite(bar?.t)&&bar.t===Math.floor(now/step)*step;
  const priceLive=state.hedgeLive??(state.step===step&&state.live);
  const live=Boolean(sourceFresh&&current&&priceLive);
  const move=bar?100*(bar.c/bar.o-1):null;
  const status=live?'LIVE ƯỚC TÍNH':sourceStatus??(!inRth?'NGOÀI RTH · TC':!current?'CHỜ NẾN M15':'GIÁ M15 CŨ · TC');
  return {...base,barTime:bar?.t,barStamp:bar?vn.format(bar.t):null,move,live,status};
}
export function hedgeSpectrum(series,mapping,state,rangePct,mode,held=false,now=Date.now()){
  if(!series||!mapping||!(mapping.ratio>0)||!finite(mapping.offset)||series.greek!=='gamma'||series.unit!=='usd_per_1pct_move')return null;
  const ref=hedgeReference(series,state,held,now,mode),rows=[];
  for(const r of series.rows??[]){
    const level=r.strike*mapping.ratio+mapping.offset;
    if(!finite(r.net)||!finite(level)||!(level>0)||!finite(r.strike))continue;
    if(rangePct>0&&Math.abs(level/mapping.target-1)>rangePct/100)continue;
    const up=-SHOCK_PCT*r.net,down=SHOCK_PCT*r.net;
    const pressure=finite(ref.move)?-ref.move*r.net:null;
    rows.push({strike:r.strike,level,gamma:r.net,up,down,pressure});
  }
  const vals=rows.filter(r=>mode==='sensitivity'?finite(r.up):finite(r.pressure));
  const amplitude=r=>Math.abs(mode==='sensitivity'?r.up:r.pressure);
  const peak=vals.reduce((a,r)=>!a||amplitude(r)>amplitude(a)?r:a,null);
  const max=peak?amplitude(peak):0;
  const total=vals.length?vals.reduce((a,r)=>a+(mode==='sensitivity'?r.up:r.pressure),0):null;
  return {symbol:series.symbol,ref,mode,rows:vals,peak,max,total,rangePct};
}
export function hedgeSummary(data){
  if(!data)return 'CHỜ GEX';
  const {symbol,ref,mode,peak,max,total,rangePct}=data;
  const scope=rangePct?'±'+rangePct+'%':'toàn phổ';
  const details=mode==='hedge'?'Δ thân M15 '+pct(ref.move)+(ref.barStamp?' · M15 '+ref.barStamp+' VN':'')+' · tổng '+dollars(total)+' USD': 'Giá ↑0,1%: '+dollars(total)+' USD · ↓0,1%: '+dollars(finite(total)?-total:null)+' USD';
  return symbol+' · '+ref.status+' · GEX '+(ref.stamp??'—')+' VN · '+details+' · '+scope+' · '+(peak&&max>0?'nhạy nhất K '+nf.format(peak.strike)+' / '+nf.format(peak.level)+' chart · '+dollars(max).replace(/^\+/,'')+' USD':'chưa có độ nhạy')+(ref.spotEstimated?' · quy đổi giá ước tính':'');
}
const buy='#39e0ad',sell='#ff7183',muted='#94a3b8';
function barColor(v){return v>0?buy:v<0?sell:muted;}
export function drawHedge({context:ctx,mediaSize:{height},layout,data,priceToY}){
  if(!layout||!data||!(height>0))return;
  const {x,half,font,rowPixels,mobile}=layout,{symbol,mode,ref,rows,peak,max,total}=data;
  const header=Math.min(height,Math.max(49,font*5+8)),width=half*2+6;
  const sensitivity=mode==='sensitivity';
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
  line(symbol+' · '+(sensitivity?'G-SENS':'HEDGE'),0,'#e5edf6',true);
  line(ref.status,1,ref.live?'#9dddc9':'#ffb45b');
  line(sensitivity?'↓0,1%        ↑0,1%':'Δ M15 '+pct(ref.move),2);
  line(sensitivity?'xanh mua · đỏ bán':'← mua  /  bán →',3);
  line(peak&&max>0?'K '+nf.format(peak.strike)+' · '+dollars(max).replace(/^\+/,''):'CHỜ DỮ LIỆU',4,peak&&max>0?'#f6c85f':'#9aaabb');
  ctx.restore();
}
