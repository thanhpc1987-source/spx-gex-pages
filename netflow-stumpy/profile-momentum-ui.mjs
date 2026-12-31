import {buildMomentumSnapshot,mergeMomentum,momentumSeries,referenceMomentum,priorSession} from './profile-momentum-core.mjs?v=20261231-dp-momentum2';
import {ny} from './rth-structure.mjs';
const HISTORY='netflow:spx-spy-dp:momentum:v1',PREF='netflow:gex:momentum-visible:v1';
const fmt=new Intl.NumberFormat('vi-VN',{maximumFractionDigits:0});
const sourceTime=new Intl.DateTimeFormat('vi-VN',{timeZone:'Asia/Ho_Chi_Minh',day:'2-digit',month:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
const signed=x=>Number.isFinite(x)?(x>0?'+':'')+fmt.format(x):'—';
export function drawDarkProfile(scope,layout,dark,priceToY,now){
  if(!layout||!dark||!dark.bins?.length)return;
  const {context:ctx,mediaSize:{height}}=scope,{left,width}=layout;
  const max=Math.max(1,...dark.bins.map(b=>b.volume)),fresh=dark.date===priorSession(ny(now).day),head=34;
  ctx.save();ctx.beginPath();ctx.rect(left,0,width,height);ctx.clip();
  ctx.fillStyle='rgba(27,22,46,.44)';ctx.fillRect(left,0,width,height);
  ctx.fillStyle='#1b2038';ctx.fillRect(left,0,width,head);
  ctx.font='bold 11px system-ui';ctx.textBaseline='top';ctx.fillStyle=fresh?'#c8b0ff':'#ffb45b';ctx.fillText('Dark Pool 5P',left+3,3,width-6);
  ctx.font='10px system-ui';ctx.fillText(dark.date.slice(5)+(fresh?'':' · CŨ'),left+3,18,width-6);
  for(const b of dark.bins){
    const a=priceToY(b.low),z=priceToY(b.high);
    if(!Number.isFinite(a)||!Number.isFinite(z)||Math.max(a,z)<head||Math.min(a,z)>height)continue;
    const top=Math.max(head,Math.min(a,z)),bottom=Math.min(height,Math.max(a,z)),cy=(top+bottom)/2;
    const rowH=Math.max(2,Math.min(14,bottom-top));
    ctx.fillStyle='rgba(170,139,240,.78)';ctx.fillRect(left+3,cy-rowH/2,Math.max(1,(width-6)*b.volume/max),rowH);
  }
  ctx.restore();
}
export function mountMomentum({chart,context,settings,chartSetup,profileStore}){
  const control=document.createElement('label');control.className='gex-switch';
  control.innerHTML='<input type="checkbox" id="gex-dp-momentum-toggle"> Pane động lượng GEX + Dark Pool';
  settings.querySelector('.gex-panel').append(control);
  const toggle=control.querySelector('input'),status=document.createElement('small');
  status.setAttribute('role','status');settings.querySelector('.gex-panel').append(status);
  const help=document.createElement('small');help.textContent='Cột tổng hợp = 40% SPX + 40% SPY + 20% DP; đường xanh dương SPX, vàng SPY, tím DP. Chỉ GEX dương và mật độ DP tạo lực hút; GEX âm không xác định hướng. Lịch sử từ lúc bắt đầu thu thập. Cột vàng cam ngoài phiên hoặc khi nguồn cũ là điểm tham chiếu tại giá cuối, không phải lịch sử hay tín hiệu mới.';settings.querySelector('.gex-panel').append(help);
  const badge=document.createElement('span');badge.id='gex-dp-momentum-score';
  badge.style.cssText='font-size:11px;color:#c7b6f8;font-weight:700;background:#172039;border:1px solid #615484;border-radius:5px;padding:4px 7px;white-space:nowrap';
  settings.after(badge);
  let enabled=chartSetup?.gex?.momentumEnabled;
  if(typeof enabled!=='boolean'){try{enabled=localStorage.getItem(PREF)!=='false';}catch{enabled=true;}}
  toggle.checked=enabled;
  let history=[],ready=false,pair=null,maps=null,dark=null,held=false,series=null,revision=0,signature='',pending=false,writing=Promise.resolve();
  const L=globalThis.LightweightCharts;
  const setText=(node,s)=>{if(node.textContent!==s)node.textContent=s;};
  function addPane(){
    if(series||!L?.HistogramSeries||!L?.LineSeries)return;
    const before=chart.panes(),factors=before.map(p=>p.getStretchFactor?.()??1),i=before.length;
    const common={priceScaleId:'right',priceLineVisible:false,autoscaleInfoProvider:()=>({priceRange:{minValue:-100,maxValue:100}}),priceFormat:{type:'custom',minMove:1,formatter:x=>signed(x)}};
    const score=chart.addSeries(L.HistogramSeries,{...common,title:'Động lượng',base:0,lastValueVisible:true},i);
    const colors={spx:'#65afff',spy:'#f0be66',dp:'#bd91ff'},lines={};
    for(const k of Object.keys(colors))lines[k]=chart.addSeries(L.LineSeries,{...common,title:k==='dp'?'DP':k.toUpperCase(),color:colors[k],lineWidth:1,lastValueVisible:false,crosshairMarkerVisible:false},i);
    score.priceScale().applyOptions({autoScale:true,scaleMargins:{top:.08,bottom:.08}});
    score.createPriceLine?.({price:0,color:'#8392ac',lineWidth:1,lineStyle:L.LineStyle?.Dashed??2,axisLabelVisible:false,title:''});
    const ref=chart.addSeries(L.HistogramSeries,{...common,title:'Tham chiếu',base:0,color:'#e7b35a',lastValueVisible:false},i);
    series={score,...lines,ref,index:i};
    try{const panes=chart.panes(),saved=chartSetup?.paneHeightRatios;
      if(Array.isArray(saved)&&saved.length===panes.length&&saved.every(x=>Number.isFinite(x)&&x>0))panes.forEach((p,j)=>p.setStretchFactor(saved[j]));
      else{const total=factors.reduce((s,x)=>s+x,0)||1;panes.forEach((p,j)=>p.setStretchFactor(j<i?factors[j]/total*.82:.18));}
    }catch{}
    signature='';
  }
  function removePane(){
    if(!series)return;const previous=series;series=null;
    for(const k of ['score','spx','spy','dp','ref'])try{chart.removeSeries(previous[k]);}catch{}
    try{if(chart.panes().length>previous.index&&chart.panes()[previous.index].getSeries().length===0)chart.removePane(previous.index);}catch{}
    signature='';
  }
  function capture(){
    if(!ready||held)return;
    const snapshot=buildMomentumSnapshot(pair,maps,dark,Date.now());
    if(!snapshot||history.some(s=>s.id===snapshot.id))return;
    history=mergeMomentum(history,snapshot);revision++;
    writing=writing.then(async()=>{
      const save=async()=>{
        const old=await profileStore(HISTORY).catch(()=>null);
        const merged=mergeMomentum([...history,...(Array.isArray(old)?old:[])],null);
        history=merged;revision++;await profileStore(HISTORY,merged);
      };
      const locks=globalThis.navigator?.locks;
      if(locks)await locks.request(HISTORY,save);else await save();
    }).catch(()=>{setText(status,'Không lưu được lịch sử động lượng; vẫn hiển thị dữ liệu phiên này.');});
  }
  function refresh(){
    const state=context(),now=Date.now(),last=state.bars?.at(-1);
    const visible=enabled&&state.symbol==='SPYUSDT';badge.hidden=!visible;badge.style.display=visible?'inline-flex':'none';
    if(!visible){removePane();return;}
    addPane();if(!series)return;
    const source=referenceMomentum(pair,maps,dark,last?.c,now);
    const live=Boolean(state.live&&!held&&source.reason==='live');
    const result=source.result,value=result?.score,hasScore=Number.isFinite(value);
    const direction=value>20?'LÊN':value< -20?'XUỐNG':'CÂN BẰNG';
    const errors={missing:'THIẾU '+(source.missing??[]).join(' + '),mixed:'GEX KHÁC PHIÊN',mapping:'GEX KHÔNG HỢP LỆ',time:'LỖI GIỜ NGUỒN'};
    const txt=hasScore?'ĐL '+signed(value)+' · '+(live?direction:held?'BẢN LƯU':'THAM CHIẾU'): 'ĐL · '+(errors[source.reason]??'CHỜ GIÁ');
    const why=held?'Đang giữ bản nguồn đã lưu':!state.live?'Giá chart chưa live':({session:'GEX phiên trước', 'dp-date':'Dark Pool khác ngày T-1',outside:'Ngoài RTH',age:'GEX quá 30 phút'})[source.reason];
    setText(badge,txt);badge.style.color=hasScore&&live?value>20?'#36e3b1':value< -20?'#ff718e':'#b6c8dd':'#e7b35a';
    const stamp=(name,time)=>Number.isFinite(time)?name+' '+sourceTime.format(time)+' VN ('+fmt.format(Math.max(0,(now-time)/60000))+' phút)':'';
    const sourceDetail=[stamp('SPX',source.leftAt),stamp('SPY',source.rightAt),source.dpDate&&'DP đến '+source.dpDate].filter(Boolean).join(' · ');
    const detail=hasScore?'SPX '+signed(result.spx)+' · SPY '+signed(result.spy)+' · DP '+signed(result.dp)+
      (Number.isFinite(result.negative)?' · tỷ trọng GEX âm gần giá '+fmt.format(result.negative*100)+'%':'')+
      (result.weak.length?' · lực hút gần giá yếu/không có: '+result.weak.join(', '):'')+
      (!live?' · '+(why??'Nguồn chưa live')+' · '+direction+' (tham chiếu)':''):
      source.reason==='mixed'?'Hai GEX phải cùng ngày phiên Mỹ; nạp lại nguồn còn cũ.':
      source.reason==='missing'?'Nạp nguồn còn thiếu trong menu Phổ 0DTE.':
      source.reason==='mapping'?'Không có mức GEX hợp lệ gần giá.':source.reason==='time'?'Kiểm tra giờ nguồn.':'Chờ giá SPYUSDT.';
    setText(status,txt+' · '+detail+(sourceDetail?' · '+sourceDetail:'')+' · Ước tính sức kéo cấu trúc, không phải dòng tiền mua/bán hoặc xác suất.');
    badge.title=status.textContent;
    const bars=state.bars??[];
    const sig=[revision,bars.length,bars[0]?.t,last?.t,last?.c,state.step,source.snapshot?.id,live,held,source.reason,value,Math.floor(now/60000)].join('|');
    if(sig===signature)return;signature=sig;
    const data=momentumSeries(history,bars,state.step,now);
    for(const k of ['score','spx','spy','dp'])series[k].setData(data[k]);
    // Reference is one visibly separate amber column at the latest displayed bar.
    // Never write it to the history or backfill preceding bars.
    const refTime=last?.t/1000,alreadyObserved=data.score.some(x=>x.time===refTime&&Number.isFinite(x.value));
    series.ref.setData(!live&&hasScore&&Number.isFinite(refTime)&&last.t<=now&&!alreadyObserved?[{time:refTime,value,color:'#e7b35a'}]:[]);
  }
  function update(){if(pending)return;pending=true;requestAnimationFrame(()=>{pending=false;refresh();});}
  toggle.addEventListener('change',()=>{enabled=toggle.checked;try{localStorage.setItem(PREF,String(enabled));}catch{}update();});
  if(enabled&&context().symbol==='SPYUSDT')addPane();
  void profileStore(HISTORY).then(v=>{history=mergeMomentum(v,null);}).catch(()=>{}).finally(()=>{ready=true;capture();update();});
  update();
  return {receive(p,m,d,h){pair=p;maps=m;dark=d;held=Boolean(h);capture();update();},update,enabled:()=>enabled};
}
