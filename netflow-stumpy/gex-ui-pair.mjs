import {gammaField,drawField} from './gex-field-0dte.mjs?v=20261224-gex-signed0';
import {gexDynamicMarks,createGexM5Feed} from './gex-dynamic.mjs?v=20261130-gex-dots1';
import {isGexRth} from './gex-sl-refresh.mjs?v=20261130-gex-events1';

import {drawGex} from './gex-profile.mjs?v=20261231-dp-momentum1';
import {gexPotentialCurve} from './gex-potential.mjs?v=20261130-gex-auto8';
import {SpectrumPrimitive} from './spectrum-primitive.mjs?v=20261104-oi-smooth1';
import {gexAccelerationZones} from './gex-acceleration-zones.mjs?v=20261216-rth-zones2';
import {RthGexLabels} from './gex-rth-labels.mjs?v=20261220-gex-axis-block1';
import {mountGex0dteCompare,profileStore} from './gex-0dte-compare-pair.mjs?v=20261231-hedge1';
import {momentumLayout} from './profile-momentum-core.mjs?v=20261231-dp-momentum2';
import {mountMomentum,drawDarkProfile} from './profile-momentum-ui.mjs?v=20261231-spx-nf1';
import {pairedGexMappings,pairedGexZones} from './gex-dex-zones-pair.mjs?v=20261220-gex-dual-axis1';
import {HEDGE_MODES,modeName,sameHedgeSession,hedgeSpectrum,hedgeSummary,drawHedge} from './gex-hedge-pressure.mjs?v=20270101-wlr45-hedge-label1';
const HEDGE_MODE_KEY='netflow:gex:profile-mode:v1';
const VISIBLE_KEY='netflow:gex:visible:v1';
const DOTS_KEY='netflow:gex:dots:v1';
const LINE_KEY='netflow:gex:paired-potential-line:v1';
const RTH_ZONES_KEY='netflow:gex:rth-zones:v1';
const GEX_DEX_ZONES_KEY='netflow:gex-dex:zones:v1';
const DP_VISIBLE_KEY='netflow:gex:dark-pool-visible:v1';
export function mountGex({chart,price,context,chartSetup=null}){
  const label=document.createElement('label');
  label.innerHTML='<input id="gex-spectrum-toggle" type="checkbox">Phổ 0DTE';
  const anchor=document.getElementById('alignment')?.closest('label');
  if(anchor)anchor.after(label);else document.querySelector('.toggles').append(label);
  const toggle=label.querySelector('input'),settings=document.createElement('details');settings.id='gex-settings';
  settings.innerHTML='<summary>Phổ 0DTE · SPX / SPY</summary><div class="gex-panel"><label class="gex-switch"><input id="spx-0dte-gex-toggle" type="checkbox">Bên trái · SPX GEX 0DTE</label><label class="gex-switch"><input id="gex-panel-toggle" type="checkbox">Bên phải · SPY GEX 0DTE</label><label class="gex-switch"><input id="gex-dark-pool-toggle" type="checkbox">Dark Pool SPY 5 phiên · tím</label><label class="gex-switch"><input id="gex-dex-zones-toggle" type="checkbox">Vùng HT / KC từ GEX</label><label class="gex-switch" title="Vùng thoát nén RTH → GEX"><input id="gex-rth-zones-toggle" type="checkbox">Thoát nén RTH</label><label class="gex-switch"><input id="gex-line-toggle" type="checkbox">Đường phổ GEX nét liền</label><label class="gex-switch"><input id="gex-dashed-toggle" type="checkbox">Đường thế năng nét đứt</label><label class="gex-switch"><input id="gex-wells-toggle" type="checkbox">Vùng hút ước tính</label><small>Nét đứt xanh trái: GEX dương · đỏ cam phải: GEX âm. Thanh dài hơn biểu thị lực hút ước tính mạnh hơn trong từng phổ. Vàng đứt: ranh giới. Dùng ATR(14) khung đang mở và dữ liệu GEX đã nạp.</small><label class="gex-switch"><input id="gex-dots-toggle" type="checkbox">Chấm động trên line GEX</label><small id="gex-dynamic-status" role="status"></small><small>HT² / KC² trên trục giá là vùng SPX và SPY cùng xác nhận.</small></div>';
  const style=document.createElement('style');
  style.textContent='#gex-settings summary{cursor:pointer;white-space:nowrap;font-size:12px}#gex-settings>summary[data-late]{color:#ffb45b}#gex-settings .gex-panel{position:fixed;top:78px;right:8px;z-index:210;box-sizing:border-box;width:min(430px,calc(100vw - 16px));max-height:calc(100dvh - 92px);overflow:auto;overscroll-behavior:contain;display:flex;flex-direction:column;gap:10px;padding:12px;background:#101e30;color:#e2e8f0;border:1px solid #4a657f;border-radius:9px;box-shadow:0 8px 26px #0008;white-space:normal}#gex-settings label:not(.gex-switch){display:flex;flex-direction:column;gap:4px;font-size:12px}#gex-settings .gex-switch{display:flex;gap:7px;align-items:center;min-height:32px}#gex-settings select{box-sizing:border-box;width:100%;background:#17283c;color:#e2e8f0;border:1px solid #496178;border-radius:5px;padding:7px;font-size:14px}#gex-settings small,#gex-tradytics-status{font-size:11px;line-height:1.5;white-space:normal;color:#b6c8dd}#gex-settings fieldset{min-width:0;margin:0;padding:9px;border:1px solid #3c536b;display:flex;flex-direction:column;gap:9px}#gex-settings legend{font-size:12px;color:#ffe4a0}#gex-settings button{min-height:36px;white-space:normal}@media(max-width:600px){#gex-settings .gex-panel{top:66px;max-height:calc(100dvh - 80px)}#gex-settings select{font-size:16px}}';
  settings.append(style);document.querySelector('.chart-actions').append(settings);
  const leftToggle=document.getElementById('spx-0dte-gex-toggle');leftToggle.checked=true;
  try{leftToggle.checked=localStorage.getItem('netflow:gex:spx0dte-visible:v1')!=='false';}catch{}
  const panelToggle=document.getElementById('gex-panel-toggle');
  const lineToggle=document.getElementById('gex-line-toggle');
  const dotsToggle=document.getElementById('gex-dots-toggle'),dotStatus=document.getElementById('gex-dynamic-status');dotsToggle.checked=true;
  const rthZonesToggle=document.getElementById('gex-rth-zones-toggle');rthZonesToggle.checked=true;
  try{rthZonesToggle.checked=globalThis.localStorage.getItem(RTH_ZONES_KEY)!=='false';}catch{}
  const srZonesToggle=document.getElementById('gex-dex-zones-toggle');srZonesToggle.checked=true;
  try{srZonesToggle.checked=globalThis.localStorage.getItem(GEX_DEX_ZONES_KEY)!=='false';}catch{}
  const getM5=createGexM5Feed();let m5Rows=[],dotFeedBusy=false,nextDotCheck=0;const dynamicState=new Map();
  toggle.checked=true;
  try{
    const saved=globalThis.localStorage.getItem(VISIBLE_KEY);
    const setup=chartSetup??JSON.parse(globalThis.localStorage.getItem('netflow-rth-lite:chart-setup:v1')||'null');
    toggle.checked=saved!==null&&saved!==undefined?saved!=='false':setup?.controls?.['gex-spectrum-toggle']??setup?.gex?.enabled??true;
    const savedDots=globalThis.localStorage.getItem(DOTS_KEY);
    dotsToggle.checked=savedDots!==null&&savedDots!==undefined?savedDots!=='false':setup?.gex?.dotsEnabled??true;
    const savedLine=globalThis.localStorage.getItem(LINE_KEY);
    lineToggle.checked=savedLine!==null&&savedLine!==undefined?savedLine==='true':setup?.gex?.pairedPotentialLinesEnabled??true;
  }catch{}
  const savedGex=chartSetup?.gex?.version>=11?chartSetup.gex:null;
  const modeLabel=document.createElement('label');modeLabel.textContent='Chế độ phổ 0DTE';
  const modeSelect=document.createElement('select');modeSelect.id='gex-profile-mode';modeSelect.setAttribute('aria-label','Chế độ phổ 0DTE');
  for(const [value,label] of [['hedge','Hedge Pressure · M15 LIVE'],['sensitivity','Gamma Sensitivity · ±0,1%'],['gex','GEX gốc']]){const option=document.createElement('option');option.value=value;option.textContent=label;modeSelect.append(option);}
  let preferred=savedGex?.profileMode??'hedge';
  try{preferred=localStorage.getItem(HEDGE_MODE_KEY)??preferred;}catch{}
  modeSelect.value=HEDGE_MODES.includes(preferred)?preferred:'hedge';
  modeLabel.append(modeSelect);const hedgeHelp=document.createElement('small');hedgeHelp.id='gex-hedge-help';
  const hedgeReadout=document.createElement('small');hedgeReadout.id='gex-hedge-status';hedgeReadout.setAttribute('role','status');hedgeReadout.style.whiteSpace='pre-line';
  settings.querySelector('.gex-panel').prepend(modeLabel,hedgeHelp,hedgeReadout);
  const darkToggle=document.getElementById('gex-dark-pool-toggle');
  darkToggle.checked=typeof savedGex?.darkPoolEnabled==='boolean'?savedGex.darkPoolEnabled:true;
  if(typeof savedGex?.darkPoolEnabled!=='boolean')try{darkToggle.checked=localStorage.getItem(DP_VISIBLE_KEY)!=='false';}catch{}
  const momentum=mountMomentum({chart,context,settings,chartSetup,profileStore});
  if(savedGex){
    for(const [node,value] of [
      [leftToggle,savedGex.spx0dteGexEnabled],[toggle,savedGex.enabled],
      [lineToggle,savedGex.pairedPotentialLinesEnabled],[dotsToggle,savedGex.dotsEnabled],
      [rthZonesToggle,savedGex.rthZonesEnabled],[srZonesToggle,savedGex.srZonesEnabled]
    ]){
      if(typeof value==='boolean')node.checked=value;
    }
    if(typeof savedGex.panelOpen==='boolean')settings.open=savedGex.panelOpen;
  }
  const dashed=document.getElementById('gex-dashed-toggle');
  const wells=document.getElementById('gex-wells-toggle');
  for(const [node,key] of [[dashed,'dashed'],[wells,'wells']]){
    const storageKey='netflow:gex:0dte:'+key+':v1';
    // Explicit chart setup takes precedence over later unsaved changes.
    if(typeof savedGex?.[key]==='boolean')node.checked=savedGex[key];
    else{
      node.checked=true;
      try{const pref=localStorage.getItem(storageKey);if(pref!==null)node.checked=pref==='true';}catch{}
    }
    node.addEventListener('change',()=>{
      try{localStorage.setItem(storageKey,String(node.checked));}catch{}
      primitive.redraw();
    });
  }
  function dynamic(state,snapshot){
    if(modeSelect.value!=='gex'||!dotsToggle.checked||!lineToggle.checked||state.symbol!=='SPYUSDT')return null;
    const time=state.now??Date.now(),bar=state.bars?.at(-1);
    if(!bar||!Number.isFinite(bar.c)||!Number.isFinite(state.step))return null;
    const key=snapshot?.profile?.label??snapshot?.symbol??'GEX',prior=dynamicState.get(key),previousStrike=prior?.revision===snapshot?.revision?prior.previousStrike:null;
    const marks=gexDynamicMarks({profile:snapshot?.profile,mapping:snapshot?.mapping,price:bar.c,m5:m5Rows.map(r=>({time:Number(r[6])+1,c:Number(r[4])})),now:time,snapshotAt:snapshot?.snapshotAt,spyV:state.spyV,takerNf:state.takerNf,signalAt:state.signalAt,previousStrike});
    dynamicState.set(key,{revision:snapshot?.revision,previousStrike:marks.target?.strike??null});dotStatus.textContent=marks.reason;return marks;
  }
  async function refreshDots(){
    const state=context(),time=state.now??Date.now();
    if(modeSelect.value!=='gex'||document.hidden||(!toggle.checked&&!leftToggle.checked)||!lineToggle.checked||!dotsToggle.checked||state.symbol!=='SPYUSDT'||state.live===false||!isGexRth(time)||dotFeedBusy||Date.now()<nextDotCheck)return;
    dotFeedBusy=true;nextDotCheck=Date.now()+30000;
    try{m5Rows=await getM5();primitive.redraw();}finally{dotFeedBusy=false;}
  }
  let zeroDtePair=null,zeroDteRange=5,profileFreshness={},darkPool=null,pairHeld=false,hedgeData={left:null,right:null};
  let mappings=pairedGexMappings(null);
  function overlayGex(series,rangePct,label){
    if(!series)return null;
    const rows=rangePct===0?series.rows:series.rows.filter(row=>Math.abs(row.mapped-series.mappedSpot)<=series.mappedSpot*rangePct/100);
    if(!rows.length)return null;
    const peak=Math.max(1,...rows.map(row=>Math.abs(row.net)));
    const potential=series.greek==='delta_flow'?null:gexPotentialCurve(series.rows,series.sourceSpot,{rangePct:7});
    return {mapping:mappings[series.symbol],snapshotAt:series.snapshotAt,symbol:series.symbol,revision:series.snapshotAt+':'+series.rows.length,profile:{label,bins:rows.map(row=>({strike:row.strike,force:10*Math.abs(row.net)/peak,sign:Math.sign(row.net)})),potential}};
  }
  function syncHedge(){
    const mode=modeSelect.value,state=context(),now=state.now??Date.now(),isGex=mode==='gex';
    state.hedgePriceRefs=new Map();
    hedgeHelp.textContent=isGex?'Phổ GEX gốc: độ dài thanh chuẩn hóa riêng SPX và SPY; dấu gamma không phải hướng lệnh.': mode==='hedge'?'H = −GEX × % thân nến M15 SPYUSDT đang chạy (proxy cho SPX/SPY), độc lập khung chart. Xanh = mua, đỏ = bán; chỉ dùng nến M15 RTH cùng ngày nguồn. Bản cũ chỉ tham chiếu; viền vàng là MAX |H| trong phạm vi chọn, không phải strike gần giá nhất.':'Mỗi strike: H↑ = −0,1 × GEX; H↓ = +0,1 × GEX. Trái là giá giảm 0,1%, phải là giá tăng 0,1%. Xanh mua, đỏ bán; viền vàng đánh dấu strike có |H| cao nhất trong phạm vi chọn. Xấp xỉ tuyến tính tại snapshot, không cần nến giá và không tái tính gamma. Độ mới chỉ phụ thuộc thời điểm GEX.';
    hedgeReadout.hidden=isGex||(!leftToggle.checked&&!toggle.checked);
    if(isGex){hedgeData={left:null,right:null};hedgeReadout.textContent='';return;}
    const mapped=(series)=>hedgeSpectrum(series,mappings[series?.symbol],state,zeroDteRange,mode,pairHeld,now);
    hedgeData={left:leftToggle.checked?mapped(zeroDtePair?.spx0dte):null,right:toggle.checked?mapped(zeroDtePair?.spy0dte):null};
    const status=[leftToggle.checked?'SPX: '+(hedgeData.left?hedgeSummary(hedgeData.left):'CHỜ GEX'):null,toggle.checked?'SPY: '+(hedgeData.right?hedgeSummary(hedgeData.right):'CHỜ GEX'):null].filter(Boolean).join('\n');
    const readout=status+'\nƯớc tính độ nhạy phòng hộ, không phải lệnh dealer thực tế. USD danh nghĩa; SPX/SPY chuẩn hóa độ dài riêng, không cộng hai nguồn.';
    if(hedgeReadout.textContent!==readout)hedgeReadout.textContent=readout;
  }
  const fields=new Map();
  function paintField(scope,state,layout,series,toY){
    if(!series||(!dashed.checked&&!wells.checked)||state.live===false)return;
    const bars=state.bars??[],spot=bars.at(-1)?.c;
    if(bars.length<15||!Number.isFinite(spot))return;
    let total=0;
    for(let i=bars.length-15;i<bars.length-1;i++){
      const bar=bars[i],previous=bars[i-1]?.c??bar.o;
      total+=Math.max(bar.h,previous)-Math.min(bar.l,previous);
    }
    const atr=total/14;
    const {ratio,offset}=series.mapping;
    const key=[series.revision,ratio,offset,zeroDteRange,spot,atr].join(':');
    let cached=fields.get(series.symbol);
    if(cached?.key!==key){
      const points=series.profile.bins.map(b=>({price:b.strike*ratio+offset,delta:b.sign*b.force/10}));
      cached={key,field:gammaField(points,spot,atr)};
      fields.set(series.symbol,cached);
    }
    if(!cached.field)return;
    const {x,half,font}=layout;
    drawField(scope.context,cached.field,x,half,font*(lineToggle.checked?3:2)+30,scope.mediaSize.height,toY,font,dashed.checked,wells.checked);
  }
  const primitive=new SpectrumPrimitive(scope=>{
    const state=context();
    if(state.symbol!=='SPYUSDT'||scope.mediaSize.width<180)return;
    const rawAnchor=Number.isFinite(state.anchor)?chart.timeScale().timeToCoordinate(state.anchor/1000):null;
    const anchor=Number.isFinite(rawAnchor)?rawAnchor:scope.mediaSize.width-1;
    const selected = zeroDtePair?.spy0dte;
    const right = toggle.checked ? overlayGex(selected, zeroDteRange, 'SPY GEX 0DTE') : null;
    const layouts=momentumLayout(scope.mediaSize.width,anchor,darkToggle.checked&&Boolean(darkPool));
    const priceToY=v=>price.priceToCoordinate(v),lineProfile=lineToggle.checked;
    const left=leftToggle.checked?overlayGex(zeroDtePair?.spx0dte,zeroDteRange,'SPX GEX 0DTE'):null;
    if(modeSelect.value!=='gex'){
      for(const [key,enabled] of [['left',leftToggle.checked],['right',toggle.checked]])if(enabled){
        const data=hedgeData[key];
        if(data)drawHedge({...scope,layout:layouts[key],data,priceToY});
        else{const {x,half,font}=layouts[key],ctx=scope.context;ctx.save();ctx.fillStyle='#ffb45b';ctx.font=font+'px system-ui';ctx.textAlign='center';ctx.fillText((key==='left'?'SPX':'SPY')+' · CHỜ GEX',x,font+5,half*2);ctx.restore();}
      }
      if(darkToggle.checked&&darkPool)drawDarkProfile(scope,layouts.dark,darkPool,priceToY,Date.now());
      return;
    }
    if(left)drawGex({...scope,layout:layouts.left,updateStatus:profileFreshness.left,profile:left.profile,mapping:left.mapping,anchor,priceToY,lineProfile:lineToggle.checked,markers:dynamic(state,left)});
    const marks=right?dynamic(state,right):null;
    if(right)drawGex({...scope,layout:layouts.right,updateStatus:profileFreshness.right,profile:right.profile,mapping:right.mapping,anchor,priceToY,lineProfile,markers:marks});
    paintField(scope,state,layouts.left,left,priceToY);
    paintField(scope,state,layouts.right,right,priceToY);
    if(darkToggle.checked&&darkPool)drawDarkProfile(scope,layouts.dark,darkPool,priceToY,Date.now());
  });price.attachPrimitive(primitive);
  const axisLabels=new RthGexLabels();
  price.attachPrimitive(axisLabels);
  function syncSupportResistance(){
    const state=context();
    if(!srZonesToggle.checked||state.symbol!=='SPYUSDT'||(!leftToggle.checked&&!toggle.checked)){
      axisLabels.setZones([]);
      return;
    }
    // Display toggles do not remove a source from the combined calculation.
    const profiles=[zeroDtePair?.spx0dte,zeroDtePair?.spy0dte].filter(Boolean)
      .map(series=>({...series,mapping:mappings[series.symbol]}));
    axisLabels.setZones(pairedGexZones({profiles,spot:state.bars?.at(-1)?.c,bars:state.bars,step:state.step,now:state.now}));
  }
  let accelerationLines=[];
  function syncAccelerationLines(){
    for(const line of accelerationLines)price.removePriceLine?.(line);accelerationLines=[];
    const state=context();
    if((!toggle.checked&&!leftToggle.checked)||!rthZonesToggle.checked||state.symbol!=='SPYUSDT'||!zeroDtePair||typeof price.createPriceLine!=='function'){
      axisLabels.setLabels([]);
      return;
    }
    const labels=[];
    const closedBars=state.bars?.filter(bar=>Number.isFinite(state.step)&&bar.t+state.step<=(state.now??Date.now()))??[];
    for(const [name,series,enabled] of [['SPX',zeroDtePair.spx0dte,leftToggle.checked],['SPY',zeroDtePair.spy0dte,toggle.checked]]){
      if(!enabled)continue;
      const profile=overlayGex(series,0,name);if(!profile)continue;
      for(const zone of gexAccelerationZones(closedBars,profile.profile,profile.mapping)){
        const color=zone.direction>0?'#35e5b1':'#ff7c70';
        accelerationLines.push(price.createPriceLine({price:zone.trigger,color,lineWidth:1,lineStyle:2,axisLabelVisible:false}));
        accelerationLines.push(price.createPriceLine({price:zone.target,color,lineWidth:2,axisLabelVisible:false}));
        labels.push(
          {price:zone.trigger,text:name+(zone.direction>0?'↑':'↓'),color},
          {price:zone.target,text:name+'→',color}
        );
      }
    }
    axisLabels.setLabels(labels);
  }
  function update({refresh=true}={}){
    syncSupportResistance();
    syncAccelerationLines();
    syncHedge();
    const hedgeMode=modeSelect.value!=='gex';
    for(const node of [lineToggle,dotsToggle,dashed,wells])node.disabled=hedgeMode;
    dotsToggle.disabled=hedgeMode||!lineToggle.checked;
    if(hedgeMode)dotStatus.textContent='Line thế năng, chấm động và vùng hút chỉ vẽ trong GEX gốc; HT/KC vẫn lấy GEX gốc.';
    else if(!lineToggle.checked)dotStatus.textContent='Bật đường nét liền để xem chấm động';
    else if(!dotsToggle.checked)dotStatus.textContent='Chấm động đang tắt';
    
    if(refresh)void refreshDots();panelToggle.checked=toggle.checked;
    syncProfileSummary();
    momentum.update();primitive.redraw();
  }
  function syncProfileSummary(){
    const summary=settings.querySelector('summary');
    const enabled=leftToggle.checked||toggle.checked||darkToggle.checked;
    const late=Boolean((leftToggle.checked&&profileFreshness.left?.late)||(toggle.checked&&profileFreshness.right?.late));
    summary.toggleAttribute('data-late',late);
    summary.textContent=(modeSelect.value==='gex'?'Phổ GEX':modeSelect.value==='hedge'?'Hedge Pressure':'Gamma Sens ±0,1%')+' · '+(late?'TRỄ LỊCH':enabled?'BẬT':'TẮT');
  }
  function persistVisibility(){
    try{localStorage.setItem('netflow:gex:spx0dte-visible:v1',String(leftToggle.checked));globalThis.localStorage.setItem(VISIBLE_KEY,String(toggle.checked));globalThis.localStorage.setItem(LINE_KEY,String(lineToggle.checked));globalThis.localStorage.setItem(DOTS_KEY,String(dotsToggle.checked));}catch{throw Error('Không lưu được lựa chọn hiển thị GEX.');}
    try{globalThis.localStorage.setItem(RTH_ZONES_KEY,String(rthZonesToggle.checked));}catch{}
    try{globalThis.localStorage.setItem(GEX_DEX_ZONES_KEY,String(srZonesToggle.checked));}catch{}
  }
  async function saveSetup(){
    const panel=await profilePanel;
    if(!panel)throw Error('Bảng Phổ 0DTE chưa sẵn sàng.');
    return {version:13,profileMode:modeSelect.value,darkPoolEnabled:darkToggle.checked,momentumEnabled:momentum.enabled(),source:'TRADYTICS',symbol:'SPX',group:'spx0dte+spy0dte',spx0dteGexEnabled:leftToggle.checked,enabled:toggle.checked,dexEnabled:false,dexLineEnabled:false,lineEnabled:lineToggle.checked,pairedPotentialLinesEnabled:lineToggle.checked,dashed:dashed.checked,wells:wells.checked,dotsEnabled:dotsToggle.checked,rthZonesEnabled:rthZonesToggle.checked,srZonesEnabled:srZonesToggle.checked,panelOpen:settings.open,profile:panel.captureSetup()};
  }
  modeSelect.addEventListener('change',()=>{try{localStorage.setItem(HEDGE_MODE_KEY,modeSelect.value);}catch{}update({refresh:false});});
  darkToggle.addEventListener('change',()=>{try{localStorage.setItem(DP_VISIBLE_KEY,String(darkToggle.checked));}catch{}update({refresh:false});});
  leftToggle.addEventListener('change',()=>{update({refresh:false});try{persistVisibility();}catch{}});
  toggle.addEventListener('change',()=>{update({refresh:false});try{persistVisibility();}catch{}});
  panelToggle.addEventListener('change',()=>{toggle.checked=panelToggle.checked;update({refresh:false});try{persistVisibility();}catch{}});
  lineToggle.addEventListener('change',()=>{update({refresh:false});void refreshDots();try{persistVisibility();}catch{}});
  dotsToggle.addEventListener('change',()=>{update({refresh:false});void refreshDots();try{persistVisibility();}catch{}});
  const publishZoneToggle=(zone,enabled)=>{if(typeof CustomEvent==='function')globalThis.dispatchEvent?.(new CustomEvent('netflow:gex-zone-visibility',{detail:{zone,enabled}}));};
  globalThis.addEventListener?.('netflow:gex-zone-visibility',event=>{
    if(event.detail?.zone==='rth')rthZonesToggle.checked=Boolean(event.detail.enabled);
    if(event.detail?.zone==='sr')srZonesToggle.checked=Boolean(event.detail.enabled);
    if(!['rth','sr'].includes(event.detail?.zone))return;
    update({refresh:false});try{persistVisibility();}catch{}
  });
  rthZonesToggle.addEventListener('change',()=>{publishZoneToggle('rth',rthZonesToggle.checked);update({refresh:false});try{persistVisibility();}catch{}});
  srZonesToggle.addEventListener('change',()=>{publishZoneToggle('sr',srZonesToggle.checked);update({refresh:false});try{persistVisibility();}catch{}});
  globalThis.addEventListener?.('netflow:gex-0dte-pair',event=>{
    const detail=event.detail;if(!detail?.pair)return;
    fields.clear();
    zeroDtePair=detail.pair;zeroDteRange=[0,1,2,5].includes(Number(detail.rangePct))?Number(detail.rangePct):5;
    mappings=pairedGexMappings(zeroDtePair);darkPool=detail.darkPool??null;pairHeld=Boolean(detail.held);
    momentum.receive(zeroDtePair,mappings,darkPool,detail.held);
    syncSupportResistance();syncAccelerationLines();syncHedge();syncProfileSummary();primitive.redraw();
  });
  if(savedGex){
    publishZoneToggle('sr',srZonesToggle.checked);
    publishZoneToggle('rth',rthZonesToggle.checked);
  }
  const profilePanel=mountGex0dteCompare(settings.querySelector('.gex-panel'), {
    savedSetup:savedGex?.profile,
    restoreVisibility:!savedGex,
    onFreshness(freshness) {
      profileFreshness=freshness;
      syncProfileSummary();syncHedge();primitive.redraw();
    },
    enableProfiles({left, right}) {
      if (left) leftToggle.checked = true;
      if (right) toggle.checked = true;
      update({refresh:false});
      try { persistVisibility(); } catch {}
    }
  }).catch(()=>null);
  update();return {update,saveSetup,needsHedgeM15:(now=Date.now(),liveOnly=false)=>modeSelect.value==='hedge'&&[[leftToggle.checked,zeroDtePair?.spx0dte],[toggle.checked,zeroDtePair?.spy0dte]].some(([on,series])=>on&&series&&(!liveOnly||sameHedgeSession(series,now))),refreshHedge:()=>{if(modeSelect.value==='hedge'){syncHedge();primitive.redraw();}}};
}




