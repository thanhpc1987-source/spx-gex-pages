import {mountEsCrosshair} from './es-crosshair.mjs?v=20270101-wlr45-hedge-label1';
import {shapeWlrBands,priorBandAtr,wlrBandPlotData} from './wlr-band-shape.mjs?v=20261129-body-div1';
import {mountWlrBandShape} from './wlr-band-shape-ui.mjs?v=20270101-wlr45-hedge-mode2';
import {WLR_ANGLE_MODE,renkoHistoryStart,angleBandSegments,mountWlrAngleBands} from './wlr-band-angle.mjs?v=20270101-wlr45-hedge-mode2';
let wlrBandShapeControl,wlrAngleLayer,chartSource,renkoInputs;
let candleRenderInputs;
import {mountSpyBodyDivergence} from './spy-body-divergence-ui.mjs?v=20261231-spx-nf1';
let spyBodyDivergenceLayer;
import {mountPriceWedges} from './price-wedge-ui.mjs?v=20261129-wedge1';
let priceWedgeLayer;
import {mountGex} from './gex-ui-pair.mjs?v=20270101-wlr45-hedge-label1';
let gexLayer;let gexFlowState={};
import {clusterTakerNf,nfOiWeights} from './cluster-taker-nf.mjs?v=20261231-spx-nf1';
import {nfAbsorption} from './nf-absorption.mjs?v=20270101-spx-nf-abs2';
let nfAbsorptionMap=new Map(),nfAbsorptionMarkers;
import {ny as nfNy,tradingDay,closeMinute} from './rth-structure.mjs';
import {clusterCandleBody} from './cluster-candle-body.mjs?v=20261218-candle-body-live2';
let takerNfClusterRows=[],compositePaneRows=[],spyCumRuns=[],spyCumOptions,spyCumPoints=[],spyCumBars=null,spyCumStep=null,nfOiWeightMap=new Map();
import {mountOiBottomBars} from './oi-bottom-bars.mjs?v=20261125-cluster-live1';
let oiBottomLayer;
import {CHART_SETUP_KEY,readChartSetup,restoreSetupControls,capturePaneHeightRatios,restorePaneHeightRatios} from './chart-setup-state.mjs?v=20261129-pane-setup2';
import {mountOrderBook} from './orderbook-ui.mjs?v=20261212-ob-gex-toggle3';
import {mountTpo} from './tpo-ui.mjs?v=20261123-tpo-trades4';
import {TPO_CONTROL_IDS} from './tpo-profile.mjs?v=20261123-tpo-trades4';
import {mountStopBreaks} from './sl-breaks-ui.mjs?v=20261130-sl-gex1';
let stopBreakLayer;
let tpoLayer;
import {h1AccumulatedStops} from './stop-loss-h1.mjs?v=20261114-slh1b';
import {StopLossBands} from './stop-loss-band.mjs?v=20261114-slh1';

import {buildH1ScoreLine,h1ScoreLineReading} from './h1-score-line.mjs?v=20261107-h1-score-line1';

import {mountChartSettings} from './chart-settings.mjs?v=20261220-chart-controls1';
import {mountH1ScoreHistogram} from './h1-box-score-ui.mjs?v=20261231-spx-nf1';

import {CurrentOiLoader} from './oi-current.mjs?v=20261106-oi-live1';




import {bodyReversalCache,REVERSAL_MODEL} from './spy-body-reversal.mjs?v=20261231-dao-onebar1';
import {bodyReversalPrimitive} from './spy-body-reversal-ui.mjs?v=20261231-dao-onebar1';
const daoV2Cache=bodyReversalCache();
import {reversalTradePrimitive} from './spy-body-reversal-display.mjs?v=20261231-hedge-dao-h1';
let daoV2Layer,daoV2Stats,daoV2Trades;
import {mountReversalStats} from './spy-body-reversal-stats-ui.mjs?v=20261231-hedge-dao-h1';
import {compositeNfSmooth} from './composite-nf-smooth.mjs?v=20261202-spy-taker1';
import {OiFastLoader} from './oi-fast-load.mjs?v=20261109-m15-flow1';

import {OiHistory} from './oi-history.mjs?v=20261104-oi-stale-fast2';

import {OiBoldCandles} from './oi-bold-candles.mjs?v=20261129-oi-border2';
import {oiCandleBars,OI_GROUP_LABELS} from './oi-candle-bars.mjs?v=20261104-oi-p62-1';

import {closedColorSourceKey,readH1ColorCache,saveH1ColorCache,archiveColorRevision} from './h1-color-cache.mjs?v=20261108-matrix-trend-no-oi1';
import {h1StripCell} from './h1-h4-strip.mjs?v=20261101-h1h4-align1';

import {chartFresh} from './chart-live.mjs?v=20261030-chart-live3';
import {chartHistoryFallback} from './chart-history-fallback.mjs?v=20261029-price-delta1';

import {wlrColorSegments} from './wlr-color-segments.mjs?v=20261108-wlr-h1-align2';
import {wlrSlopeThickness,WLR_SLOPE_DEFAULTS} from './wlr-slope-thickness.mjs?v=20261029-price-delta1';
import {wlrSoftColors} from './wlr-soft-color.mjs?v=20261029-price-delta1';
import {wlrH1Styles} from './wlr-h1-style.mjs?v=20261108-wlr-score-color3';
import {wlrDisplayColors,WLR_COLOR_DEFAULTS} from './wlr-display-color.mjs?v=20261029-price-delta1';
import {createSeriesWriter} from './chart-data-cache.mjs?v=20261029-price-delta1';
import {COMPOSITE_STRENGTH_VERSION,STEPS,parseKlines,composite,strengthPhaseLineStyle,directionalVolumeDelta,volumeDeltaStrengthValue,symmetricPriceRange,calculateVolumeStrength,analyze,weightedPriceBands,dayBoundaryTimes} from './engine.mjs?v=20261220-chart-perf1';
import {spyUsdtSessionChange} from './spy-session-change.mjs?v=20261110-spy-post-close1';
import {load,getJSON} from './data.mjs?v=20261220-chart-perf1';
import {oiWidthByBar} from './oi-width.mjs?v=20261029-oi-width1';
import {loadForexCalendar,selectCalendarEvents,calendarEventState,actualVsForecast,CALENDAR_TIME_ZONE} from './forex-calendar.mjs?v=20261126-calendar-path1';
const $=id=>document.getElementById(id),fmt=x=>Number.isFinite(x)?x.toLocaleString('en-US',{maximumFractionDigits:2}):'—',fmtK=x=>Number.isFinite(x)?`${(x/1000).toLocaleString('en-US',{maximumFractionDigits:2})}K`:'—';
const L=window.LightweightCharts;
let chart,price,series={},marks,cache=null,chartLiveResponse=false,rows={},volumeStrengthRows=[],spyVolumeDeltaRows=[],maps={},priceBandMap=new Map(),wlrInverseCorrelationMap=new Map(),exposureAnchorTime=null,dayBoundaries=[],dayFrame=0,controller,generation=0,loading=false,lastSuccess=null,serverOffsetMs=0;
const colors={SPYUSDT:'#5ba8ff',QQQUSDT:'#c194ff',COMPOSITE:'#38dfba'};
let displayVolumeStrengthRows=[];
let h1ScoreLineState={points:[],preview:[],timeline:[],previewMeta:null};
let h1CandleMap=new Map(),h1H4CandleMap=new Map(),h1ReadoutMap=new Map(),abaBandFrame=0;
let h1H4StripFrame=0,h1ScoreLayer=null;
let geometryOiRevision=0;
let h1CacheAttempt='',h1CacheArchive=null,h1HistoryKnown=false,h1HistoryRevision=null,studyColorInput=null;

let volumeStrengthMap=new Map(),wlrThicknessMap=new Map(),wlrColorMap=new Map(),wlrH1StyleMap=new Map(),spyBodyColorMap=new Map();
const usesH1WlrStyle=()=>$('symbol').value==='SPYUSDT'&&$('interval').value==='15m';
function wlrH1StyleText(x){
  if(!x?.ready)return 'WLR theo H1: xám, 2 px · chờ điểm H1 đủ dữ liệu hoặc điểm trước đã hết hạn; không coi thiếu dữ liệu là điểm 0.';
  const score=x.score>0?'+'+x.score:String(x.score),tone={confirmed:'đồng thuận',weak:'lực yếu',conflict:'điểm nghịch màu hộp · vàng mảnh',neutral:'hộp trung tính'}[x.tone];
  const time=t=>new Date(t).toLocaleTimeString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh',hour:'2-digit',minute:'2-digit'}),box=Number.isFinite(x.blockStart)?`${time(x.blockStart)}–${time(x.blockStart+3600000)} (VN)`:'—';
  return `WLR theo H1 ${box} · điểm ${score}/±5 · hộp ${x.boxDirection>0?'↑':x.boxDirection<0?'↓':'↔'} · ${tone} · ${fmt(x.width)}/7 px${x.preview?' · TẠM 3/4: màu hộp xem trước, nét nhạt tối đa 3 px':x.historical?' · tô đúng hộp trong lịch sử sau khi H1 đóng; không phải tín hiệu đã biết từ đầu hộp':' · điểm khóa'}. Điểm mô tả đồng thuận, không phải xác suất.`;
}
const oiHistory=new OiHistory();



const currentOiLoader=new CurrentOiLoader({get:getJSON,now:()=>Date.now()+serverOffsetMs,onData:(sample,error)=>{oiBottomLayer?.updateLiveSample(error?null:sample,Date.now()+serverOffsetMs);}});
const oiFastLoader=new OiFastLoader({history:oiHistory,get:getJSON,onData:applyOiHistoryData,onState:handleOiLoadState});
const oiBoldCandles=new OiBoldCandles();
const stopLossBands=new StopLossBands();
const lockedStops=new Map();
let oiBarState={points:new Map()};
let oiWidths=new Map(),oiStamp='',oiAppliedSamples=[],oiWidthClock=-1;
const flowColors={
  COMPOSITE:{up:'rgba(39,211,164,.82)',down:'rgba(255,91,116,.82)'}
};
const LIVE_REFRESH_MS=3000;
const COMPOSITE_PANE_MODE_KEY='netflow:composite-pane-mode:v1';
let compositePaneMode='taker',compositePaneFormatMode='';
try{if(globalThis.localStorage?.getItem(COMPOSITE_PANE_MODE_KEY)==='body')compositePaneMode='body';}catch{}
const writeSeries=createSeriesWriter();
const optionCache=new WeakMap(),markerCache=new WeakMap();
function setOptions(target,options){const key=JSON.stringify(options);if(optionCache.get(target)===key)return;target.applyOptions(options);optionCache.set(target,key);}
function setMarkers(target,data){const key=JSON.stringify(data);if(markerCache.get(target)===key)return;target.setMarkers(data);markerCache.set(target,key);}
let studiesWorker=null,studyKey='',studyResultKey='',statsWorker=null,statsRequest=0,statsData=null,statsContext='';
const CALENDAR_REFRESH_MS=5*60*1000;
const FIT_WINDOW_MS=36*60*60*1000,FIT_HALF_WINDOW_MS=12*60*60*1000,DOUBLE_TAP_MS=360,DOUBLE_TAP_DISTANCE=28,TAP_MOVE_TOLERANCE=14;
const SETUP_STORAGE_KEY=CHART_SETUP_KEY;
let nfSmoothRows=[],nfSmoothMap=new Map();
const spyBodyVolumeEnabled=()=>$('spy-volume-body-toggle')?.checked&&$('symbol').value==='SPYUSDT'&&$('interval').value==='15m';
const nfSmoothEnabled=()=>$('nf-smooth-toggle')?.checked&&$('symbol').value==='SPYUSDT'&&$('interval').value==='15m';

const SETUP_CONTROL_IDS=['spy-body-divergence-toggle','price-wedge-toggle','oi-bottom-toggle','dao-v2-toggle','nf-smooth-toggle','nf-smooth-window','symbol','interval','days','signal','composite','alignment','price-bands','wlr-soft-colors','wlr-band-colors','wlr-band-spy-v-colors','wlr-band-inverse-correlation-colors','wlr-band-inverse-correlation-threshold','pivot-zones','phase-width','candle-h1-box-color','oi-candle-bars-toggle','oi-candle-pin-toggle','oi-delta-percentile','oi-bold-candles-toggle','spy-volume-body-toggle','markers','double-tap-full','calendar-impact','calendar-currency','composite-nf-mirror','nf-oi-weight-toggle','nf-absorption-toggle','h1-color-strip-toggle'];
let statsMap=new Map(),pivotZoneState={ready:false,reason:'history',support:null,resistance:null},pivotZoneKey='',inspectedTime=null;
let calendarState={events:[],updatedAt:null,loading:false};
let pendingSavedTimeRange=null,pendingSavedLogicalRange=null,pendingSavedPriceRanges=null,saveSetupTimer=null;
const sourceName=key=>({SPYUSDT:'SPY',QQQUSDT:'QQQ',COMPOSITE:'Composite'}[key]);
const signed=x=>Number.isFinite(x)?`${x>0?'+':''}${fmt(x)}`:'—';
const signLabel=x=>x>0?'+':x<0?'−':'0';
function syncCompositePaneModeButton(){
  const bodyMode=compositePaneMode==='body',button=$('composite-nf-mode');
  if(button){button.textContent=bodyMode?'Pane C: Thân nến':'Pane C: Taker NF';button.setAttribute('aria-pressed',String(bodyMode));button.title=bodyMode?'Đang hiển thị tổng độ dài thân nến giá có dấu, cập nhật theo nến live. Nhấn để chuyển về Taker NF.':'Đang hiển thị Taker NF tích lũy. Nhấn để chuyển sang tổng độ dài thân nến giá live.';}
}
const symmetricAutoscale=original=>{const info=original();return info?.priceRange?{...info,priceRange:symmetricPriceRange(info.priceRange)}:info;};
const LOWER_PANE_SCALE_MARGINS={top:.08,bottom:.08};
const tone=x=>x>0?'positive':x<0?'negative':'neutral';
const calendarDay=new Intl.DateTimeFormat('vi-VN',{timeZone:CALENDAR_TIME_ZONE,weekday:'short',day:'2-digit',month:'2-digit'});
const calendarTime=new Intl.DateTimeFormat('vi-VN',{timeZone:CALENDAR_TIME_ZONE,hour:'2-digit',minute:'2-digit',hourCycle:'h23'});
const calendarImpactLabel={High:'High',Medium:'Medium',Low:'Low',Holiday:'Nghỉ','Non-Economic':'Khác'};

function renderCalendar(){
  const list=$('calendar-list'),statusNode=$('calendar-status');if(!list||!statusNode)return;
  const events=selectCalendarEvents(calendarState.events,{impact:$('calendar-impact').value,currency:$('calendar-currency').value});
  const oldRows=new Map([...list.querySelectorAll('.calendar-row')].map(row=>[row.dataset.key,row])),scrollTop=list.scrollTop,positioned=list.dataset.positioned==='true',fragment=document.createDocumentFragment();
  for(const event of events){
    const key=`${event.timestamp}|${event.country}|${event.title}`,state=calendarEventState(event),comparison=actualVsForecast(event);let row=oldRows.get(key);
    if(!row){row=document.createElement('div');row.dataset.key=key;row.innerHTML='<span class="calendar-time"><b></b><small></small></span><span class="calendar-currency"></span><span class="calendar-impact"></span><span class="calendar-title"></span><span class="calendar-value calendar-actual"></span><span class="calendar-value calendar-forecast"></span><span class="calendar-value calendar-previous"></span>';}
    row.className=`calendar-row ${state.key}${event.actual?' released':''}`;row.title=`${event.title} · ${state.label}${event.actual?` · ${comparison.label}`:''}`;
    row.querySelector('.calendar-time b').textContent=calendarTime.format(event.timestamp);row.querySelector('.calendar-time small').textContent=calendarDay.format(event.timestamp);
    row.querySelector('.calendar-currency').textContent=event.country;
    const impact=row.querySelector('.calendar-impact');impact.className=`calendar-impact ${event.impact.toLowerCase().replace(/[^a-z]+/g,'-')}`;impact.textContent=calendarImpactLabel[event.impact]??event.impact;
    row.querySelector('.calendar-title').textContent=event.title;
    const actual=row.querySelector('.calendar-actual');actual.className=`calendar-value calendar-actual ${comparison.key}`;actual.textContent=event.actual||'—';actual.title=`Thực tế · ${comparison.label}`;
    const forecast=row.querySelector('.calendar-forecast');forecast.textContent=event.forecast||'—';forecast.title='Dự báo';
    const previous=row.querySelector('.calendar-previous');previous.textContent=event.previous||'—';previous.title='Kỳ trước';
    fragment.append(row);
  }
  if(!events.length){const empty=document.createElement('div');empty.className='calendar-empty';empty.textContent=calendarState.events.length?'Không có tin phù hợp trong khoảng gần đây. Thử chọn “Tất cả”.':'Chưa có dữ liệu lịch.';fragment.append(empty);}
  list.replaceChildren(fragment);
  if(positioned)list.scrollTop=scrollTop;else requestAnimationFrame(()=>{const next=[...list.children].find(row=>row.classList.contains('future')||row.classList.contains('now'));if(next)list.scrollTop=Math.max(0,next.offsetTop-list.offsetTop-Math.round(list.clientHeight*.45));list.dataset.positioned='true';});
  if(calendarState.updatedAt){
    const age=Date.now()-calendarState.updatedAt,stale=age>26*60*60000,released=events.filter(event=>event.actual).length;statusNode.className=`calendar-status${stale?' stale':''}`;statusNode.textContent=`${events.length} tin · ${released} đã có thực tế · cập nhật ${calendarTime.format(calendarState.updatedAt)} ${calendarDay.format(calendarState.updatedAt)}${stale?' · snapshot cũ':''}`;
  }
}

async function refreshCalendar(){
  if(calendarState.loading)return;calendarState.loading=true;$('calendar-refresh').disabled=true;$('calendar-refresh').classList.add('loading');
  const statusNode=$('calendar-status');statusNode.className='calendar-status';statusNode.textContent='Đang nạp lịch Forex Factory…';
  try{const data=await loadForexCalendar();calendarState={...data,loading:false};renderCalendar();}
  catch(error){calendarState.loading=false;statusNode.className='calendar-status error';statusNode.textContent=`${error.message}. ${calendarState.events.length?'Đang giữ bản gần nhất.':'Mở Forex Factory bằng liên kết bên dưới.'}`;}
  finally{$('calendar-refresh').disabled=false;$('calendar-refresh').classList.remove('loading');}
}
class VariableWidthLineRenderer{
  update(data,options){this.data=data;this.options=options;}
  draw(target,priceToCoordinate){
    const bars=this.data?.bars,range=this.data?.visibleRange;if(!bars?.length||!range)return;
    target.useBitmapCoordinateSpace(({context,horizontalPixelRatio,verticalPixelRatio})=>{
      context.save();context.strokeStyle=this.options.color;context.lineCap='butt';context.lineJoin='round';
      // Both endpoints must be inside the visible range; off-screen custom bars can carry stale x coordinates.
      const start=Math.max(1,range.from+1),end=Math.min(bars.length,range.to);
      for(let i=start;i<end;i++){
        const previous=bars[i-1],current=bars[i],a=previous.originalData,b=current.originalData;
        if(!Number.isFinite(a?.value)||!Number.isFinite(b?.value))continue;
        const xGap=current.x-previous.x;if(!Number.isFinite(xGap)||xGap<=0||xGap>Math.max(2,this.data.barSpacing*1.6))continue;
        const y1=priceToCoordinate(a.value),y2=priceToCoordinate(b.value);if(y1===null||y2===null)continue;
        for(const segment of wlrColorSegments({x:previous.x*horizontalPixelRatio,y:y1*verticalPixelRatio,color:a.phaseColor,width:a.width},{x:current.x*horizontalPixelRatio,y:y2*verticalPixelRatio,color:b.phaseColor,width:b.width},this.options.color)){context.lineWidth=Math.max(1,Math.round((segment.width??b.width??1)*verticalPixelRatio));context.beginPath();context.strokeStyle=segment.color;context.moveTo(segment.x1,segment.y1);context.lineTo(segment.x2,segment.y2);context.stroke();}
      }
      context.restore();
    });
  }
}
class VariableWidthLineSeries{
  constructor(){this.lineRenderer=new VariableWidthLineRenderer;}
  renderer(){return this.lineRenderer;}
  update(data,options){this.lineRenderer.update(data,options);}
  priceValueBuilder(data){return [data.value];}
  isWhitespace(data){return !Number.isFinite(data?.value);}
  defaultOptions(){return {...L.customSeriesDefaultOptions,color:'#f6c85f',baseLineVisible:false,priceLineVisible:false,lastValueVisible:false,title:''};}
  destroy(){}
}
function status(text,error=false){$('status').textContent=text;$('status').classList.toggle('error',error);}
function isChartLive(){return chartLiveResponse&&chartFresh(cache,Date.now()+serverOffsetMs,lastSuccess?.getTime());}
function updateSpyUsdtSessionChange(){
 const node=$('spyusdt-session-change');
 if(!node)return;
 const state=spyUsdtSessionChange(rows.SPYUSDT??[],{step:STEPS[$('interval').value],now:Date.now()+serverOffsetMs});
 node.hidden=false;
 if(!state){node.textContent='SPY —';node.title='Chờ giá SPYUSDT và nến đóng phiên Post';node.className='';delete node.dataset.changePct;delete node.dataset.session;return;}
 const signed=`${state.changePct>=0?'+':''}${state.changePct.toFixed(2)}%`;
 const freshness=isChartLive()?'':' · DỮ LIỆU CŨ';
 const label=`SPY ${signed}${state.volatile?' · TT BIẾN ĐỘNG · GIẢM VOLUME':''}${freshness}`;
 if(node.textContent!==label)node.textContent=label;
 node.className=state.volatile?'warning':state.changePct>0?'up':state.changePct<0?'down':'flat';
 node.dataset.changePct=String(state.changePct);node.dataset.session=state.session;
 node.title=`SPYUSDT · giá đóng Post ${fmt(state.reference)} (${state.postDay} · ${state.postClock} New York) · giá mới nhất ${fmt(state.current)} · nến ${new Date(state.lastTime).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'})} (VN) · ngưỡng cảnh báo |%| > ${state.threshold.toLocaleString('vi-VN')}%`;
}
function setLive(){
 const node=$('live-indicator'),wasLive=node.classList.contains('live'),live=isChartLive();
 node.textContent=live?'● CHART LIVE':cache?'● CHART DELAYED':'● CHART KHÔNG LIVE';node.className=live?'live':'offline';
 updateSpyUsdtSessionChange();
 let source=$('chart-source-status');if(!source){source=document.createElement('p');source.id='chart-source-status';source.setAttribute('role','status');source.style.cssText='color:#f6c85f;font:12px/1.6 system-ui;margin:8px 0';$('chart').insertAdjacentElement('beforebegin',source);}
 source.hidden=live||!cache;const last=(rows[$('symbol').value]??[]).findLast(r=>r.end<(cache?.serverTime??0));
 const missing=['SPYUSDT','QQQUSDT'].filter(symbol=>!(rows[symbol]?.length));
 source.textContent=live?'':(cache?.historical?'LỊCH SỬ ĐÃ LƯU':'DỮ LIỆU CŨ')+' · DELAYED'+(missing.length?' · thiếu '+missing.join('/'):'')+' · nến đóng cuối '+(last?new Date(last.end+1).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'}):'—')+' (giờ VN). Đang thử kết nối lại Binance; dự báo phân vị tạm dừng.';
 scheduleAbaBandColors();
}
function syncChartFrameButtons(){for(const id of ['chart-frame-m15','chart-frame-h1']){const button=$(id);if(!button)continue;const active=$('interval').value===button.dataset.interval;button.setAttribute('aria-pressed',String(active));button.style.background=active?'#1d4e67':'';button.style.color=active?'#e5f4ff':'';button.style.borderColor=active?'#55b8e5':'';}}
function setupChartActions(){
  const actions=document.querySelector('.chart-actions'),fit=$('chart-fit'),live=$('live-indicator');
  if(!actions||!fit||!live)return;
  if(!$('spyusdt-session-change')){const badge=document.createElement('span');badge.id='spyusdt-session-change';badge.textContent='SPY —';badge.setAttribute('aria-live','polite');live.insertAdjacentElement('afterend',badge);}
  fit.insertAdjacentElement('afterend',live);
  const frame=document.createElement('span');frame.id='chart-frame-switch';frame.style.cssText='display:inline-flex;gap:3px;align-items:center';frame.setAttribute('aria-label','Khung biểu đồ');
  for(const [id,label,value] of [['chart-frame-m15','M15','15m'],['chart-frame-h1','H1','1h']]){const button=document.createElement('button');button.id=id;button.type='button';button.textContent=label;button.dataset.interval=value;button.setAttribute('aria-pressed','false');button.title=`Chuyển biểu đồ sang khung ${label}`;button.onclick=()=>{if($('interval').value!==value){$('interval').value=value;updateH1TrendAgeReadout();refresh(true);}syncChartFrameButtons();syncDisplayModeButtons();};frame.append(button);}
  live.insertAdjacentElement('afterend',frame);
  const half=document.createElement('button');half.id='chart-fit-half';half.type='button';half.title='Hiển thị các nến trong 0,5 ngày gần nhất';half.textContent='Fit 0.5 ngày';live.insertAdjacentElement('afterend',half);
  const save=document.createElement('button');save.id='chart-save';save.type='button';save.title='Lưu lựa chọn biểu đồ, Phổ 0DTE, tỷ lệ các ô và vùng thời gian trên trình duyệt này';save.textContent='Lưu setup';save.setAttribute('aria-live','polite');half.insertAdjacentElement('afterend',save);
  const vix=$('chart-vix-quote');if(vix)live.insertAdjacentElement('afterend',vix);
  const alignmentLabel=$('alignment')?.closest('label');if(alignmentLabel){alignmentLabel.lastChild.textContent='SPY V Δ nến';alignmentLabel.dataset.pane='strength-spy-v';alignmentLabel.title='Histogram Delta / SMA20(volume): vẽ trực tiếp giá trị chuẩn hóa, không chia 2 và không chặn ±1; spike +3 và +5 giữ đúng biên độ. Thang histogram riêng đối xứng quanh 0. Màu theo dấu SPY V: dương xanh, âm đỏ, bằng 0 hoặc thiếu dữ liệu màu xám.';}
  const compositeLabel=$('composite')?.closest('label');if(compositeLabel)compositeLabel.title='Σ C Taker NF tích lũy có dấu từ đúng mã đang chọn ở Nguồn Strength (SPY, QQQ hoặc Composite = SPY + QQQ), theo cụm màu SPY V thân nến; đổi màu hoặc thiếu dữ liệu thì bắt đầu lại. Cập nhật cả nến live khoảng 3 giây; cột live có thể thay đổi đến khi đóng. Màu theo dấu tổng NF: dương xanh, âm đỏ, bằng 0 xám; thang riêng đối xứng chung tâm 0 với Strength.';
  const phaseLabel=$('phase-width')?.closest('label');if(phaseLabel){phaseLabel.hidden=true;const button=document.createElement('button');button.id='wlr-width-mode';button.type='button';button.className='display-mode-button';phaseLabel.insertAdjacentElement('afterend',button);}
  if(!$('wlr-soft-colors')){const input=document.createElement('input');input.id='wlr-soft-colors';input.type='checkbox';input.checked=true;input.hidden=true;const button=document.createElement('button');button.id='wlr-soft-color-mode';button.type='button';button.className='display-mode-button';button.append(input,document.createElement('span'));$('wlr-width-mode').insertAdjacentElement('afterend',button);}
  if(!$('candle-h1-box-color')){const input=document.createElement('input');input.id='candle-h1-box-color';input.type='checkbox';input.checked=true;input.hidden=true;const button=document.createElement('button');button.id='h1-box-candle-mode';button.type='button';button.className='display-mode-button';button.append(input,'Nến theo Hộp H1: TẮT');$('wlr-soft-color-mode').insertAdjacentElement('afterend',button);}
  if(!$('wlr-band-colors')){const input=document.createElement('input');input.id='wlr-band-colors';input.type='checkbox';input.checked=true;input.hidden=true;const button=document.createElement('button');button.id='wlr-band-color-mode';button.type='button';button.className='display-mode-button';button.append(input,document.createElement('span'));$('h1-box-candle-mode').insertAdjacentElement('afterend',button);}
  if(!$('wlr-band-spy-v-colors')){const input=document.createElement('input');input.id='wlr-band-spy-v-colors';input.type='checkbox';input.checked=false;input.hidden=true;const button=document.createElement('button');button.id='wlr-band-spy-v-color-mode';button.type='button';button.className='display-mode-button';button.append(input,document.createElement('span'));$('wlr-band-color-mode').insertAdjacentElement('afterend',button);}
  if(!$('wlr-band-inverse-correlation-colors')){const input=document.createElement('input');input.id='wlr-band-inverse-correlation-colors';input.type='checkbox';input.checked=false;input.hidden=true;const button=document.createElement('button');button.id='wlr-band-inverse-correlation-color-mode';button.type='button';button.className='display-mode-button';button.append(input,document.createElement('span'));$('wlr-band-spy-v-color-mode').insertAdjacentElement('afterend',button);}
  if(!$('wlr-band-inverse-correlation-threshold')){const label=document.createElement('label'),select=document.createElement('select');label.id='wlr-band-inverse-correlation-threshold-label';label.textContent='Ngưỡng SPY–QQQ ';select.id='wlr-band-inverse-correlation-threshold';for(const [value,text] of [['-0.70','−0,70'],['-0.50','−0,50'],['-0.25','−0,25']]){const option=document.createElement('option');option.value=value;option.textContent=text;select.append(option);}select.value='-0.70';select.title='Ngưỡng tương quan Pearson rolling của % thay đổi giá đóng cửa SPY và QQQ.';label.append(select);$('wlr-band-inverse-correlation-color-mode').insertAdjacentElement('afterend',label);}

  const spySessionChange=$('spyusdt-session-change');if(spySessionChange)live.insertAdjacentElement('afterend',spySessionChange);
  const hint=document.querySelector('.hint');if(hint)hint.textContent='Tuổi H1 và trạng thái ΔOI hiển thị trên chart. Màu nến theo SPY V thân nến; nến đồng thuận OI dùng màu riêng.';
}
function syncDisplayModeButtons(){
  const soft=$('wlr-soft-color-mode');if(soft){const on=$('wlr-soft-colors').checked,h1=usesH1WlrStyle();soft.querySelector('span').textContent=`Màu WLR ${h1?'theo H1':'dốc + SPY V'}: ${on?'BẬT':'TẮT'}`;soft.setAttribute('aria-pressed',String(on));soft.title=h1?'SPY M15: hướng theo màu H1 đã khóa. Màu theo hộp điểm: điểm dương xanh, âm đỏ, 0 hoặc thiếu điểm xám. Lịch sử tô đúng hộp sau khi H1 đóng, không phải tín hiệu đã biết ở đầu hộp. Tạm 3/4 chỉ đổi phần đang chạy và theo màu hộp xem trước. Tắt để về màu C×V.':'Dốc WLR/σ và SPY V, Composite làm khóa mềm; tắt để về màu C×V. Chế độ điểm H1 áp dụng trên SPY M15.';}
  const wlrBandButton=$('wlr-band-color-mode');if(wlrBandButton){const on=Boolean($('wlr-band-colors')?.checked);wlrBandButton.querySelector('span').textContent=`Màu biên WLR: ${on?'BẬT':'TẮT'}`;wlrBandButton.setAttribute('aria-pressed',String(on));wlrBandButton.title='Bật để tô hai biên WLR; tắt để dùng màu trung tính.';}
  const wlrBandSpyVButton=$('wlr-band-spy-v-color-mode');if(wlrBandSpyVButton){const on=Boolean($('wlr-band-spy-v-colors')?.checked);wlrBandSpyVButton.querySelector('span').textContent=`Biên WLR theo SPY V: ${on?'BẬT':'TẮT'}`;wlrBandSpyVButton.setAttribute('aria-pressed',String(on));wlrBandSpyVButton.title='Bật để màu hai biên WLR khớp màu thân nến theo SPY V: dương xanh, âm đỏ, bằng 0 hoặc thiếu dữ liệu xám. Tắt để tô theo hướng dốc WLR.';}
  const inverseButton=$('wlr-band-inverse-correlation-color-mode');if(inverseButton){const on=Boolean($('wlr-band-inverse-correlation-colors')?.checked),threshold=Number($('wlr-band-inverse-correlation-threshold')?.value??WLR_INVERSE_CORR_DEFAULT),thresholdText=threshold.toLocaleString('vi-VN',{minimumFractionDigits:2,maximumFractionDigits:2});inverseButton.querySelector('span').textContent=`Biên WLR SPY–QQQ ≤ ${thresholdText}: ${on?'BẬT':'TẮT'}`;inverseButton.setAttribute('aria-pressed',String(on));inverseButton.title=`Tô hai biên WLR màu vàng khi tương quan Pearson rolling 24 nến của % thay đổi giá SPY và QQQ ≤ ${thresholdText}. Nếu không đủ dữ liệu hoặc tương quan chưa đạt ngưỡng, giữ màu theo chế độ WLR đang chọn.`;}
  const width=$('wlr-width-mode'),h1Candle=$('h1-box-candle-mode'),trendWidth=$('phase-width').checked,h1BoxColor=$('candle-h1-box-color')?.checked;
  if(width){const h1=usesH1WlrStyle(),soft=$('wlr-soft-colors').checked&&$('symbol').value==='SPYUSDT';width.textContent=`Độ dày WLR: ${h1?(trendWidth?'Điểm H1':'Cố định 3'):soft?(trendWidth?'Dốc/σ + khóa mềm':'Cố định 3'):(trendWidth?'Dốc·R² + V×C':'C×V')}`;width.title=h1?'SPY M15: 2 + |điểm H1| = 2–7 px. Màu lấy dấu điểm; thiếu dữ liệu giữ 2 px. Không thêm EWMA. Đoạn lịch sử căn đúng hộp tạo điểm sau khi H1 đóng. Điểm tạm 3/4 chỉ cho nến đang chạy, nhạt và tối đa 3 px. Tắt: cố định 3 px. Điểm mô tả đồng thuận, không phải xác suất.':soft?'Độ dày theo dốc/σ + khóa mềm, tối đa 8; tắt dùng nét cố định 3.':trendWidth?'Độ dày 2–10 theo dốc/R² và V×C.':'Độ dày theo đồng thuận Composite × SPY V';width.setAttribute('aria-pressed',String(trendWidth));}
  if(h1Candle){h1Candle.lastChild.textContent=`Dải H1/H4 và nến H1: ${h1BoxColor?'BẬT':'TẮT'}`;h1Candle.title='Hiện dải hộp và điểm H1 trên SPY M15, dải hộp và màu nến trên SPY H1. Bao gồm cuối tuần khi có dữ liệu. Xanh = UP, đỏ = DOWN, xám = WAIT. Lớp hộp được ưu tiên hơn màu tuổi trend và cụm Giá×SPY V.';h1Candle.setAttribute('aria-pressed',String(Boolean(h1BoxColor)));}
}
function restoreSavedSetup(){
  try{
    const saved=readChartSetup(),valid=Boolean(saved);
    if(valid){
      restoreSetupControls(saved.controls,SETUP_CONTROL_IDS,$);
      const from=Number(saved.timeRange?.from),to=Number(saved.timeRange?.to);if(Number.isFinite(from)&&Number.isFinite(to)&&to>from)pendingSavedTimeRange={from,to};
      const logical=saved.logicalRange;if(Number.isFinite(logical?.from)&&Number.isFinite(logical?.to)&&logical.to>logical.from)pendingSavedLogicalRange=logical;
      if(Array.isArray(saved.priceRanges))pendingSavedPriceRanges=saved.priceRanges.length>=3?[saved.priceRanges[0],null]:saved.priceRanges;
    }
    const migrationKey='netflow:enable-h1-box-candle-default:v1';
    if(!localStorage.getItem(migrationKey)){
      $('candle-h1-box-color').checked=true;
      if(valid){saved.controls['candle-h1-box-color']=true;localStorage.setItem(SETUP_STORAGE_KEY,JSON.stringify(saved));}
      localStorage.setItem(migrationKey,'done');
    }
  }catch{$('candle-h1-box-color').checked=true;}
}
function applySavedTimeRange(data){
  if(!pendingSavedTimeRange||!data.length)return false;
  const first=data[0].t/1000,last=data.at(-1).t/1000,saved=pendingSavedTimeRange,from=Math.max(first,saved.from),to=Math.min(last,saved.to);pendingSavedTimeRange=null;
  if(!(to>from))return false;
  if(pendingSavedLogicalRange&&first<=saved.from&&last>=saved.to)chart.timeScale().setVisibleLogicalRange(pendingSavedLogicalRange);
  else chart.timeScale().setVisibleRange({from,to});
  pendingSavedLogicalRange=null;scheduleDaySeparators();return true;
}
function zoomSeries(){return [price,series.spyCum];}
function capturePriceRanges(){return zoomSeries().map((item,index)=>{
  const height=chart.panes()[index]?.getHeight();if(!item||!Number.isFinite(height)||height<2)return null;
  const top=item.coordinateToPrice(0),bottom=item.coordinateToPrice(height-1);
  return Number.isFinite(top)&&Number.isFinite(bottom)&&top!==bottom?{minValue:Math.min(top,bottom),maxValue:Math.max(top,bottom)}:null;
});}
function restoreSavedPriceRanges(){
  const ranges=pendingSavedPriceRanges;pendingSavedPriceRanges=null;if(!ranges)return;
  zoomSeries().forEach((item,index)=>{
    if(index===1)return;
     const range=ranges[index];if(!item||!Number.isFinite(range?.minValue)||!Number.isFinite(range?.maxValue)||range.maxValue<=range.minValue)return;
    // A one-frame autoscale sets the exact price span; turn it off to keep subsequent live updates from resetting zoom.
    const original=item.options().autoscaleInfoProvider;
    item.applyOptions({autoscaleInfoProvider:()=>({priceRange:range})});
    chart.priceScale('right',index).applyOptions({autoScale:true});
    requestAnimationFrame(()=>{chart.priceScale('right',index).applyOptions({autoScale:false});item.applyOptions({autoscaleInfoProvider:original??(provider=>provider())});});
  });
}
async function saveChartSetup(){
  const button=$('chart-save');
  if(!button||button.disabled)return;
  button.disabled=true;
  try{
    if(!gexLayer)throw Error('Chờ Phổ 0DTE khởi tạo rồi lưu lại.');
    const gex=await gexLayer.saveSetup();
    const paneHeightRatios=capturePaneHeightRatios(chart);
    if(!paneHeightRatios)throw Error('Chưa đo được kích thước pane; chờ chart hiển thị rồi lưu lại');
    const controls={};for(const id of SETUP_CONTROL_IDS){const node=$(id);if(node)controls[id]=node.type==='checkbox'?node.checked:node.value;}
    const visible=chart.timeScale().getVisibleRange(),timeRange=visible&&Number.isFinite(Number(visible.from))&&Number.isFinite(Number(visible.to))?{from:Number(visible.from),to:Number(visible.to)}:null;
    const logicalRange=chart.timeScale().getVisibleLogicalRange(),priceRanges=capturePriceRanges();
    const tkV2Saved=daoV2Stats?daoV2Stats.saveSetup():true;
    localStorage.setItem(SETUP_STORAGE_KEY,JSON.stringify({...readChartSetup(),version:1,savedAt:Date.now(),controls:{...controls,...(gex?{'gex-spectrum-toggle':gex.enabled}:{})},timeRange,logicalRange,priceRanges,...(paneHeightRatios?{paneHeightRatios}:{}),...(gex?{gex}:{})}));
    const restoredSetup=readChartSetup();
    if(gex&&JSON.stringify(restoredSetup?.gex)!==JSON.stringify(gex))throw Error('Chưa xác nhận được lựa chọn Phổ 0DTE đã lưu.');
    const verified=restoredSetup?.paneHeightRatios;
    if(!verified||verified.length!==paneHeightRatios.length||verified.some((ratio,index)=>ratio!==paneHeightRatios[index]))throw Error('Chưa xác nhận được tỷ lệ pane đã lưu; hãy thử lại');
    button.textContent='✓ '+paneHeightRatios.map(ratio=>Math.round(ratio*100)).join('/')+'%';
    button.title='Đã lưu setup chart trên trình duyệt này · tỷ lệ các pane: '+paneHeightRatios.map(ratio=>(ratio*100).toFixed(1)+'%').join(' / ')+(tkV2Saved?'':' · Phần setup TK V₂ chưa lưu được; xem trạng thái riêng của TK V₂.');
  }catch(error){button.textContent='Không lưu được';button.title=error.message;}
  finally{button.disabled=false;}
  clearTimeout(saveSetupTimer);saveSetupTimer=setTimeout(()=>{button.textContent='Lưu setup';button.title='Lưu lựa chọn biểu đồ, Phổ 0DTE, tỷ lệ các ô và vùng thời gian trên trình duyệt này';},1800);
}

function mergedFlowRatios(r){if(!Array.isArray(r))return r;if(r.length===3||r.length===4){const flow=Math.max(.22,Math.min(.40,r[2]));return [1-flow,flow];}return r;}
function restoreSavedPaneLayout(){
  const ratios=mergedFlowRatios(readChartSetup()?.paneHeightRatios);
  if(!ratios)return;
  // Auto fullscreen and the chart's ResizeObserver settle after init.
  // Reapply once at that size, without locking subsequent user drags.
  requestAnimationFrame(()=>requestAnimationFrame(()=>{
    restorePaneHeightRatios(chart,ratios);
    scheduleH1H4Strip();scheduleH1Status();requestAnimationFrame(positionFixedPaneReadouts);
  }));
}

function resetStudies(){
  priceWedgeLayer?.update(null);
  daoV2Cache.clear();daoV2Layer?.setData({points:[],last:null},false);daoV2Stats?.setContext(null);
  studyKey='';studyResultKey='';statsMap=new Map();++statsRequest;h1CacheAttempt='';h1CacheArchive=null;studyColorInput=null;$('chart').dataset.h1ColorCache='empty';

  pivotZoneState={ready:false,reason:'history',support:null,resistance:null};h1CandleMap=new Map();h1H4CandleMap=new Map();h1ReadoutMap=new Map();
}
function colorStorage(){try{return globalThis.localStorage;}catch{return null;}}
function recordH1ColorPaint(){if(h1CandleMap.size||h1H4CandleMap.size)requestAnimationFrame(()=>{$('chart').dataset.firstH1ColorPaintMs??=String(Math.round(performance.now()));});}
function h1BodyColorSourceKey(data){
  const key=closedColorSourceKey(data);
  return key?`body-v1|${key}`:key;
}
function restoreH1Colors(data){
  if($('symbol').value!=='SPYUSDT'||h1CandleMap.size||h1H4CandleMap.size)return;
  const sourceKey=h1BodyColorSourceKey(data);if(!sourceKey||sourceKey===h1CacheAttempt)return;h1CacheAttempt=sourceKey;
  if(h1HistoryKnown&&h1HistoryRevision===null)return;
  const saved=readH1ColorCache(colorStorage(),data,{sourceKey,archiveRevision:h1HistoryRevision});if(!saved)return;
  h1CacheArchive=saved.archiveRevision;h1CandleMap=new Map(saved.h1.map(state=>[state.t,state]));h1H4CandleMap=new Map(saved.strip.map(state=>[state.t,state]));
  $('chart').dataset.h1ColorCache='restored';recordH1ColorPaint();
}
function ensureStudiesWorker(){
  if(!studiesWorker){
    studiesWorker=new Worker(new URL('./studies-worker.mjs?v=20261231-h1-label1',import.meta.url),{type:'module'});
    studiesWorker.onmessage=({data})=>{
      if(data.type==='history-ready'){
        h1HistoryKnown=true;h1HistoryRevision=archiveColorRevision(data.archive);
        if(h1CacheArchive!==null&&h1CacheArchive!==h1HistoryRevision){h1CacheArchive=null;h1CandleMap=new Map();h1H4CandleMap=new Map();h1ReadoutMap=new Map();$('chart').dataset.h1ColorCache='rejected';updateH1TrendAgeReadout();scheduleH1H4Strip();if(cache)render(false);}
        return;
      }
      if(data.key!==studyKey)return;
      if(data.partial==='h1'){
        h1CacheArchive=null;h1CandleMap=new Map((data.result?.h1CandleColors??[]).map(state=>[state.t,state]));h1H4CandleMap=new Map((data.result?.h1H4CandleColors??[]).map(state=>[state.t,state]));h1ReadoutMap=new Map((data.result?.h1ReadoutColors??[]).map(state=>[state.t,state]));$('chart').dataset.h1ColorCache='fresh';
        if(studyColorInput?.key===data.key)saveH1ColorCache(colorStorage(),studyColorInput.raw,{sourceKey:studyColorInput.sourceKey,archiveRevision:archiveColorRevision(data.archive),h1:data.result?.h1CandleColors??[],strip:data.result?.h1H4CandleColors??[]});
        updateH1TrendAgeReadout();scheduleH1H4Strip();if($('candle-h1-box-color')?.checked||usesH1WlrStyle()||$('h1-score-line-toggle')?.checked)render(false);recordH1ColorPaint();return;
      }
      if(data.error){$('chart').dataset.studyStatus='error';$('chart').dataset.studyError=data.error;studyKey='';return;}
      h1CacheArchive=null;const r=data.result;pivotZoneState=r.pivot;h1CandleMap=new Map((r.h1CandleColors??[]).map(state=>[state.t,state]));h1H4CandleMap=new Map((r.h1H4CandleColors??[]).map(state=>[state.t,state]));h1ReadoutMap=new Map((r.h1ReadoutColors??[]).map(state=>[state.t,state]));
      $('chart').dataset.h1ColorCache='fresh';studyResultKey=data.key;
      $('chart').dataset.studyStatus='ready';$('chart').dataset.studyComputeMs=String(Math.round(data.computeMs));
      updateH1TrendAgeReadout();updatePivotZones();scheduleAbaBandColors();if($('candle-h1-box-color')?.checked||usesH1WlrStyle()||$('h1-score-line-toggle')?.checked)render(false);
    };
    studiesWorker.onerror=()=>{$('chart').dataset.studyStatus='error';studyKey='';studiesWorker?.terminate();studiesWorker=null;h1HistoryKnown=false;h1HistoryRevision=null;};
  }
}
function requestStudies(){
  if(!cache)return;
  const symbol=$('symbol').value,interval=$('interval').value,p=rows[symbol]??[],closed=p.filter(r=>r.end<cache.serverTime);
  if(!closed.length)return;
  const options={geometry:false,channels:false};
  const sourceKey=h1BodyColorSourceKey(cache);
  const useH1Smooth=Boolean(usesH1WlrStyle());
  const key=`${symbol}|${interval}|${$('days').value}|${closed[0]?.t}|${closed.at(-1)?.t}|${closed.length}|trimmed|${sourceKey??''}|ageH1:${Number(useH1Smooth)}:${geometryOiRevision}|h1label:${symbol==='SPYUSDT'&&interval==='1h'?Math.floor(cache.serverTime/STEPS['15m']):''}`;
  if(key===studyKey)return;studyKey=key;
  ensureStudiesWorker();
  studyColorInput={key,raw:cache,sourceKey};
  $('chart').dataset.studyStatus='loading';$('chart').dataset.studyRequests=String(Number($('chart').dataset.studyRequests??0)+1);
  studiesWorker.postMessage({key,sourceKey,rows,volumeRows:volumeStrengthRows,symbol,interval,options,now:cache.serverTime,raw:cache,useH1Smooth,geometryOiSamples:oiStamp==='15m'?oiAppliedSamples:[]});
}
function requestStats(){
  if(!cache)return;
  const context=[$('symbol').value,$('signal').value,$('interval').value].join('|');
  if(statsData===rows&&statsContext===context)return;
  statsData=rows;statsContext=context;
  if(!statsWorker){
    statsWorker=new Worker(new URL('./stats-worker.mjs?v=20261029-price-delta1',import.meta.url),{type:'module'});
    statsWorker.onmessage=({data})=>{if(data.id!==statsRequest||data.error)return;statsMap=data.stats;showTooltip(inspectedTime??rows[$('symbol').value]?.at(-1)?.t);};
    statsWorker.onerror=()=>{statsWorker?.terminate();statsWorker=null;statsData=null;};
  }
  statsWorker.postMessage({id:++statsRequest,rows,symbol:$('symbol').value,source:$('signal').value,step:STEPS[$('interval').value]});
}


const isCompactChart=()=>matchMedia('(max-width: 760px)').matches;
const isTouchChart=()=>matchMedia('(pointer: coarse)').matches||navigator.maxTouchPoints>0;
function applyResponsiveChartOptions(){
  if(!chart)return;
  const compact=isCompactChart(),touch=isTouchChart(),full=isFullChart();
  chart.applyOptions({
    layout:{fontSize:compact?11:12},
    rightPriceScale:{autoScale:true,minimumWidth:compact?58:64,tickMarkDensity:compact?3.5:2.5},
    timeScale:{timeVisible:true,secondsVisible:false,rightOffsetPixels:compact?68:96,barSpacing:compact?7:6,minBarSpacing:compact?.8:.5,lockVisibleTimeRangeOnResize:true,minimumHeight:compact?30:0},
    handleScroll:{mouseWheel:true,pressedMouseMove:true,horzTouchDrag:true,vertTouchDrag:touch&&full},
    handleScale:{mouseWheel:true,pinch:true,axisPressedMouseMove:{time:true,price:true},axisDoubleClickReset:{time:true,price:true}},
    kineticScroll:{touch:true,mouse:false}
  });
  const host=$('chart');host.dataset.lwcVersion=L.version();host.dataset.touchProfile=touch?'touch':'pointer';host.dataset.compactProfile=String(compact);host.dataset.verticalTouchDrag=String(touch&&full);host.dataset.priceAxisMinWidth=String(compact?58:64);
}
function init(){
  if(!L){status('Không tải được thư viện chart cục bộ. Kiểm tra network hoặc tải lại trang.',true);return false;}
  const controls=document.querySelector('.toggles'),card=document.querySelector('.chart-card');
  const settings=mountChartSettings(controls,card);
  const settingsTools=settings.querySelector('.chart-settings-tools');
  let bandStorage=null;try{bandStorage=globalThis.localStorage;}catch{}
  wlrBandShapeControl=mountWlrBandShape({document,storage:bandStorage,onChange:()=>updateAbaBandColors()});
  SETUP_CONTROL_IDS.push('wlr-band-shape','wlr-angle-reference','wlr-renko-brick-mode','wlr-renko-brick-atr','wlr-angle-lock-price-v2');
  chart=L.createChart($('chart'),{autoSize:true,layout:{background:{type:'solid',color:'#0e1726'},textColor:'#91a5bd',fontSize:12,attributionLogo:true},grid:{vertLines:{color:'#1a283a'},horzLines:{color:'#1a283a'}},crosshair:{mode:L.CrosshairMode.Normal,doNotSnapToHiddenSeriesIndices:true,vertLine:{visible:true,labelVisible:true},horzLine:{visible:true,labelVisible:true}},timeScale:{timeVisible:true,secondsVisible:false,rightOffsetPixels:96,barSpacing:6,minBarSpacing:.5,lockVisibleTimeRangeOnResize:true},rightPriceScale:{autoScale:true,minimumWidth:64,tickMarkDensity:2.5},handleScroll:{mouseWheel:true,pressedMouseMove:true,horzTouchDrag:true,vertTouchDrag:false},handleScale:{mouseWheel:true,pinch:true,axisPressedMouseMove:{time:true,price:true},axisDoubleClickReset:{time:true,price:true}},kineticScroll:{touch:true,mouse:false},localization:{locale:'vi-VN',timeFormatter:t=>new Date(t*1000).toLocaleString('en-US',{timeZone:'America/New_York',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'})}});
  applyResponsiveChartOptions();
  price=chart.addSeries(L.CandlestickSeries,{title:'',priceFormat:{type:'price',precision:1,minMove:.1},priceLineVisible:true,priceLineColor:'#36ddbd',priceLineWidth:1,priceLineStyle:L.LineStyle.Dashed,lastValueVisible:true,borderVisible:false},0);
  price.priceScale().applyOptions({scaleMargins:{top:.1,bottom:.18}});
  wlrAngleLayer=mountWlrAngleBands({chart,price,host:$('chart')});
  priceWedgeLayer=mountPriceWedges({chart,price,actions:settingsTools,host:$('chart')});
  $('chart').dataset.priceChartStyle='CANDLES';
  stopBreakLayer=mountStopBreaks({chart,price,host:$('chart')});
  oiBottomLayer=mountOiBottomBars({chart,actions:settingsTools,host:$('chart'),L,writeSeries});
  oiBottomLayer.button.addEventListener('click',scheduleH1Status);
  const nfOiInput=document.createElement('input');nfOiInput.id='nf-oi-weight-toggle';nfOiInput.type='checkbox';nfOiInput.hidden=true;nfOiInput.checked=true;
  const nfOiButton=document.createElement('button');nfOiButton.type='button';nfOiButton.id='nf-oi-weight-mode';
  const nfOiLabel=document.createElement('span');nfOiLabel.id='nf-oi-weight-label';nfOiLabel.textContent='NF×ΔOI: BẬT';
  nfOiButton.append(nfOiInput,nfOiLabel);nfOiButton.setAttribute('aria-pressed','true');
  nfOiButton.title='Bật/tắt hiệu chỉnh histogram C Taker NF SPY: w = 1 + 0,5 × tanh(ΔOI/P50(|ΔOI| của 20 nến đóng trước)). Thiếu hoặc cũ OI: w=1. Line Σ RTH vẫn là NF thật.';
  oiBottomLayer.button.after(nfOiButton);
  const absInput=document.createElement('input');absInput.id='nf-absorption-toggle';absInput.type='checkbox';absInput.hidden=true;absInput.checked=readChartSetup()?.controls?.['nf-absorption-toggle']!==false;
  const absButton=document.createElement('button');absButton.type='button';absButton.id='nf-absorption-mode';absButton.append(absInput,document.createElement('span'));nfOiButton.after(absButton);
  absButton.title='NF hấp thụ SPY M15/H1 RTH đã đóng · cyan: hấp thụ bán; cam: hấp thụ mua. Cột riêng = −NF gốc từng nến, cùng pane và USDT. Tô nhạt cột C Taker NF tương ứng, giữ độ cao gốc.';
  absButton.title+=' Hình vuông cùng màu trên chart SPY: cyan dưới đáy nến hấp thụ bán, cam trên đỉnh nến hấp thụ mua; không thay đổi thang giá.';
  absButton.onclick=()=>{absInput.checked=!absInput.checked;try{const saved=readChartSetup()??{version:1,controls:{}};localStorage.setItem(SETUP_STORAGE_KEY,JSON.stringify({...saved,controls:{...saved.controls,'nf-absorption-toggle':absInput.checked}}));}catch{}render(false);};
  const stripInput=document.createElement('input');stripInput.id='h1-color-strip-toggle';stripInput.type='checkbox';stripInput.hidden=true;stripInput.checked=readChartSetup()?.controls?.['h1-color-strip-toggle']!==false;
  const stripButton=document.createElement('button');stripButton.id='h1-color-strip-mode';stripButton.type='button';
  const stripLabel=document.createElement('span');stripLabel.id='h1-color-strip-label';stripButton.append(stripInput,stripLabel);
  stripButton.title='Chỉ bật/tắt dải ô màu H1/H4 ở mép trên pane C Taker NF dưới cùng. Không đổi màu nến, điểm H1, SPY V hoặc C Taker NF.';
  absButton.after(stripButton);
  const wlrProjection=document.createElement('button');wlrProjection.type='button';wlrProjection.id='wlr-projection-mode';wlrProjection.hidden=true;wlrProjection.textContent='WLR: 45°';
  wlrProjection.title='Đổi giữa 45° trên màn hình và khóa mức giá biên. Hai chế độ không thể đồng thời đúng khi zoom độc lập hai trục.';
  wlrProjection.onclick=()=>wlrBandShapeControl.toggleProjection();
  stripButton.after(wlrProjection);
  stripButton.addEventListener('click',()=>{
    stripInput.checked=!stripInput.checked;
    try{const saved=readChartSetup()??{version:1,controls:{}};localStorage.setItem(SETUP_STORAGE_KEY,JSON.stringify({...saved,controls:{...saved.controls,'h1-color-strip-toggle':stripInput.checked}}));}catch{}
    syncColorStripButton();scheduleH1H4Strip();
  });
  syncColorStripButton();
  nfOiButton.addEventListener('click',()=>{
    nfOiInput.checked=!nfOiInput.checked;
    try{const saved=readChartSetup()??{version:1,controls:{}};localStorage.setItem(SETUP_STORAGE_KEY,JSON.stringify({...saved,controls:{...saved.controls,'nf-oi-weight-toggle':nfOiInput.checked}}));}catch{}
    render(false);
  });
  price.attachPrimitive(oiBoldCandles);
  price.attachPrimitive(stopLossBands);
  daoV2Layer=bodyReversalPrimitive(chart,price);
  daoV2Trades=reversalTradePrimitive(chart,price);
  daoV2Stats=mountReversalStats({host:card,actions:document.querySelector('.chart-actions'),requestContext:()=>render(false),onReport:(report,visible)=>daoV2Trades.setData(report,visible)});

  mountOrderBook({chart,price,host:$('chart'),actions:settingsTools,symbolControl:$('symbol')});
  series.priceMid=chart.addCustomSeries(new VariableWidthLineSeries,{color:'#8794a5',baseLineVisible:false,priceLineVisible:false,lastValueVisible:false,title:''},0);
  for(const key of ['priceUpper','priceLower'])series[key]=chart.addSeries(L.LineSeries,{color:'#4aa3ff',lineWidth:2,lineStyle:L.LineStyle.Dashed,priceLineVisible:false,lastValueVisible:false,title:''},0);
  for(const key of ['priceUpperPreview','priceLowerPreview'])series[key]=chart.addSeries(L.LineSeries,{color:'#4aa3ff',lineWidth:2,lineStyle:L.LineStyle.Dashed,priceLineVisible:false,lastValueVisible:false,crosshairMarkerVisible:false,title:''},0);
  for(const [key,color,width,style,last,title] of [
    ['pivotResistanceMid','#ffb454',1,L.LineStyle.Solid,true,'KC'],
    ['pivotSupportMid','#5bc8ff',1,L.LineStyle.Solid,true,'HT']
  ])series[key]=chart.addSeries(L.LineSeries,{color,lineWidth:width,lineStyle:style,priceLineVisible:false,lastValueVisible:last,crosshairMarkerVisible:false,title},0);
  spyBodyDivergenceLayer=mountSpyBodyDivergence({chart,L,price,writeSeries,controls:document.querySelector('.toggles'),actions:document.querySelector('.chart-actions'),host:$('chart'),requestRender:()=>render(false)});
  // Only price and SPY taker flow panes are created.
  series.COMPOSITE=chart.addSeries(L.HistogramSeries,{priceScaleId:'taker-flow-strength-overlay',base:0,color:flowColors.COMPOSITE.up,title:'',priceLineVisible:false,lastValueVisible:false,priceFormat:{type:'custom',formatter:fmtK},autoscaleInfoProvider:symmetricAutoscale},1);
  series.COMPOSITE.priceScale().applyOptions({autoScale:true,scaleMargins:LOWER_PANE_SCALE_MARGINS});
  series.NFABS=chart.addSeries(L.HistogramSeries,{priceScaleId:'taker-flow-strength-overlay',base:0,color:'#29dff5',title:'',priceLineVisible:false,lastValueVisible:false,priceFormat:{type:'custom',formatter:fmtK},autoscaleInfoProvider:symmetricAutoscale},series.COMPOSITE.getPane().paneIndex());
  spyCumOptions={priceScaleId:'right',baseValue:{type:'price',price:0},topLineColor:'#36e3b1',bottomLineColor:'#ff6870',topFillColor1:'transparent',topFillColor2:'transparent',bottomFillColor1:'transparent',bottomFillColor2:'transparent',lineWidth:3,priceLineVisible:false,lastValueVisible:false,title:'',crosshairMarkerRadius:3,priceFormat:{type:'custom',minMove:.01,formatter:x=>fmt(x)+'M'},autoscaleInfoProvider:symmetricAutoscale};
  series.spyCum=chart.addSeries(L.BaselineSeries,spyCumOptions,1);
  series.spyCum.priceScale().applyOptions({autoScale:true,visible:true,scaleMargins:LOWER_PANE_SCALE_MARGINS});
  series.spyCum.createPriceLine({price:0,color:'#65758b',lineWidth:1,lineStyle:L.LineStyle.Dotted,axisLabelVisible:true,title:'0'});
  $('chart').dataset.compositeHistogramPane=String(series.COMPOSITE.getPane().paneIndex());
  for(const [id,label] of [['composite-flow-fixed',`C Taker NF · ${sourceName($('signal').value)}`]]){const node=document.createElement('div');node.id=id;node.className='pane-fixed-readout missing';node.textContent=`${label} —`;$('chart').append(node);}
  $('chart').dataset.compositeNetflowPane='removed';$('chart').dataset.netflowPane='removed';$('chart').dataset.takerFlowOverlay='spy-only';$('chart').dataset.compositeStrengthOverlay='pane-1-independent-scales-shared-zero-center';$('chart').dataset.compositeStrengthOverlayLabel='C Taker NF';$('chart').dataset.fixedReadoutSide='left-legend';$('chart').dataset.strengthLineWidth='1';$('chart').dataset.spyVolumeDeltaPane='removed';$('chart').dataset.spyVolumeDeltaScale='symmetric-overlay';$('chart').dataset.spyVolumeDeltaTitle='hidden';$('chart').dataset.compositeStrengthSource='spy-only';$('chart').dataset.spyVolumeStrengthLabel='not-displayed';$('chart').dataset.spyVolumeStrengthUnits='signed-2dp';$('chart').dataset.spyVolumeStrengthPositive='#f6c85f';$('chart').dataset.spyVolumeStrengthNegative='#f3f6fb';
  $('chart').dataset.wlrColorMode='hysteresis-closed-bars';$('chart').dataset.wlrColorEnter=String(WLR_COLOR_DEFAULTS.enter);$('chart').dataset.wlrColorExit=String(WLR_COLOR_DEFAULTS.exit);
  $('chart').dataset.compositeStrengthVersion=COMPOSITE_STRENGTH_VERSION;
  $('chart').dataset.commonVolumeInput='true-taker-quote-delta-70-30';
  // Restore the saved proportional split once; later resizes follow the chart's stretch factors.
  if(!restorePaneHeightRatios(chart,mergedFlowRatios(readChartSetup()?.paneHeightRatios)))restorePaneHeightRatios(chart,[.76,.24]);
  marks=L.createSeriesMarkers(price,[]);
  // Independent price markers: no changes to session markers or WLR price scaling.
  nfAbsorptionMarkers=L.createSeriesMarkers(price,[],{autoScale:false,zOrder:'top'});
  mountEsCrosshair({chart,price,host:$('chart'),symbolControl:$('symbol'),settingsTools,getCurrentSpy:()=>isChartLive()&&$('symbol').value==='SPYUSDT'?rows.SPYUSDT?.at(-1)?.c:null});
  chart.subscribeCrosshairMove(p=>{if(!p.sourceEvent)return;inspectedTime=p.time?p.time*1000:null;showTooltip(inspectedTime??rows[$('symbol').value]?.at(-1)?.t);});
  $('chart').addEventListener('pointerleave',()=>{inspectedTime=null;showTooltip(rows[$('symbol').value]?.at(-1)?.t);});
  chart.timeScale().subscribeVisibleLogicalRangeChange(()=>{scheduleDaySeparators();scheduleH1H4Strip();scheduleH1Status();});
  window.addEventListener('resize',()=>{applyResponsiveChartOptions();scheduleDaySeparators();scheduleH1H4Strip();scheduleH1Status();requestAnimationFrame(positionFixedPaneReadouts);requestAnimationFrame(updateCandleCountdown);});
  window.addEventListener('orientationchange',()=>setTimeout(()=>{applyResponsiveChartOptions();window.dispatchEvent(new Event('resize'));},120));
  const paneLayoutObserver=new ResizeObserver(()=>{scheduleH1H4Strip();scheduleH1Status();requestAnimationFrame(positionFixedPaneReadouts);});
  for(const element of [$('chart'),...chart.panes().map(pane=>pane.getHTMLElement())].filter(Boolean))paneLayoutObserver.observe(element);
  let scoreInputs=null;
  h1ScoreLayer=mountH1ScoreHistogram({chart,host:$('chart'),storage:colorStorage(),getState:({forScoreLine=false}={})=>{
    const active=$('symbol').value==='SPYUSDT'&&$('interval').value==='15m'&&(forScoreLine||$('candle-h1-box-color')?.checked);
    if(!active)return {active:false};
    const bars=rows.SPYUSDT??[],flowRows=rows.SPYUSDT??[],oiMap=oiStamp==='15m'?oiWidths:new Map(),now=cache?.serverTime??Date.now();
    if(!scoreInputs||scoreInputs.bars!==bars||scoreInputs.flowRows!==flowRows||scoreInputs.oi!==oiMap||scoreInputs.bands!==priceBandMap){
      const points=oiCandleBars(bars,spyVolumeDeltaRows,flowRows,oiMap,STEPS['15m'],now,{filterPin:true,history:true,minOiMultiplier:1,oiPercentile:.62}).points;
      scoreInputs={bars,flowRows,bands:priceBandMap,deltas:new Map(spyVolumeDeltaRows.map(r=>[r.t,r])),flows:new Map(flowRows.map(r=>[r.t,r])),oi:oiMap,oiPoints:points};
    }
    return {...scoreInputs,active:true,states:h1CandleMap,now,scoreRevision:geometryOiRevision+'|'+studyResultKey};
  }});
  bindChartGestures();
  return true;
}
function mixColor(from,to,t){return '#'+from.map((v,i)=>Math.round(v+(to[i]-v)*t).toString(16).padStart(2,'0')).join('');}
function candlePalette(x){
  if(!x?.direction)return {body:'#68778a',wick:'#8290a2',border:'#76869a'};
  const intensity=Math.min(1,.32+.68*Math.sqrt(Math.max(0,Math.min(1,x.agreement))));
  const target=x.direction>0?[8,232,169]:[255,65,99];
  return {body:mixColor([91,105,124],target,intensity),wick:mixColor([112,126,145],target,Math.min(1,intensity+.1)),border:mixColor([74,89,108],target,Math.min(1,intensity+.06))};
}
function candleClusterPalette(x){
  if(!x?.group)return {body:'#657384',wick:'#8794a4',border:x?.transition?'#f6c85f':'#748294'};
  const palettes=x.group>0?{weak:['#3f746d','#6e9b92','#35645e'],medium:['#249e84','#62c9b3','#19866e'],strong:['#18d6a3','#56f2c8','#0cb989']}:{weak:['#805f69','#aa8791','#6d4e58'],medium:['#bc526a','#e48799','#9f4056'],strong:['#ff4d70','#ff8da1','#df3659']},colors=palettes[x.level]??palettes.weak;
  if(x.counter){const muted=x.group>0?['#526f72','#80999b','#466064']:['#806972','#aa9099','#6e5961'];return {body:muted[0],wick:muted[1],border:x.transition?'#f6c85f':muted[2]};}
  return {body:colors[0],wick:colors[1],border:x.transition?'#f6c85f':colors[2]};
}

function lineData(data,key){return data.map(x=>Number.isFinite(x[key])?{time:x.t/1000,value:x[key]}:{time:x.t/1000});}
function h1BoxCandlePalette(row,state){
  const direction=state?.direction??0,target=direction>0?[24,214,163]:direction<0?[255,77,112]:[103,119,140],quality=Math.max(.20,Math.min(1,state?.quality??.35)),intensity=(state?.preview?.48:.68)+quality*(state?.preview?.24:.28);
  return {body:mixColor([68,82,99],target,intensity),wick:mixColor([105,120,138],target,Math.min(1,intensity+.10)),border:state?.preview?'#f6c85f':mixColor([57,70,86],target,Math.min(1,intensity+.14))};
}
function priceLineData(data,compositeStrength,volumeStrength,trendThickness){
  const trendMode=$('phase-width').checked,h1=usesH1WlrStyle(),soft=$('wlr-soft-colors')?.checked&&$('symbol').value==='SPYUSDT',colorOptions={step:STEPS[$('interval').value],closedBefore:cache?.serverTime??Infinity};
  const displayColors=h1&&soft?data.map(x=>wlrH1StyleMap.get(x.t)):soft?wlrSoftColors(rows[$('symbol').value]??[],data,compositeStrength,volumeStrength,colorOptions):wlrDisplayColors(data,compositeStrength,volumeStrength,colorOptions);
  $('chart').dataset.wlrColorModel=h1&&soft?'h1-box-score':soft?'slope-sigma-composite-soft':'composite-volume';
  wlrColorMap=new Map(displayColors.map(x=>[x.t,x]));$('chart').dataset.wlrEarlyCount=String(displayColors.filter(x=>x.early).length);
  if(!h1)delete $('chart').dataset.wlrH1Alignment;
  if(h1){
    wlrThicknessMap=wlrH1StyleMap;$('chart').dataset.wlrH1Alignment='same-box-history';$('chart').dataset.wlrThicknessModel=trendMode?'h1-box-score':'fixed';$('chart').dataset.wlrThicknessMax=String(trendMode?7:3);$('chart').dataset.wlrVolumeSource='h1-box-score';
    for(const key of ['wlrThicknessTrendWeight','wlrThicknessWindow','wlrThicknessPairs'])delete $('chart').dataset[key];
  }else if(soft){wlrThicknessMap=new Map(displayColors.map(x=>[x.t,x]));$('chart').dataset.wlrThicknessModel=trendMode?'slope-sigma-soft':'fixed';$('chart').dataset.wlrThicknessMax=String(trendMode?8:3);}
  return data.map((x,i)=>{
    if(!Number.isFinite(x.mid))return {time:x.t/1000};
    const phase=strengthPhaseLineStyle(compositeStrength.get(x.t),volumeStrength.get(x.t),{thin:WLR_SLOPE_DEFAULTS.minWidth,neutral:3,thick:WLR_SLOPE_DEFAULTS.maxWidth}),trend=trendThickness.get(x.t);
    const width=h1?(trendMode?wlrH1StyleMap.get(x.t)?.width??2:3):soft?(trendMode?displayColors[i].width??2:3):(trendMode&&Number.isFinite(trend?.width)?trend.width:phase.width);
    return {time:x.t/1000,value:x.mid,width,phaseColor:displayColors[i].color};
  });
}
function flowData(data,key){const palette=flowColors[key];return data.map(x=>Number.isFinite(x.net)?{time:x.t/1000,value:x.net,color:x.net>=0?palette.up:palette.down}:{time:x.t/1000});}
function spyVSignColor(value){
  if(!Number.isFinite(value)||value===0)return '#68778a';
  return value>0?'#08e8a9':'#ff4163';
}
function volumeDeltaBandData(data,spyVByTime){
  return data.map(x=>({time:x.t/1000,value:volumeDeltaStrengthValue(x.value),color:spyVSignColor(spyVByTime.get(x.t)?.adjusted)}));
}
function applyOiHistoryData(data){
 const {interval,samples,saved,source}=data;if($('interval').value!==interval||oiStamp!==interval)return;
 const host=$('chart'),changed=samples.length!==oiAppliedSamples.length||samples.some((row,i)=>row.timestamp!==oiAppliedSamples[i]?.timestamp||row.sumOpenInterest!==oiAppliedSamples[i]?.sumOpenInterest);
 host.dataset.oiHistorySamples=String(samples.length);host.dataset.oiHistorySaved=String(saved);
 if(source==='saved'&&!changed)return;
 const now=cache?.interval===interval?cache.serverTime:Date.now()+serverOffsetMs;
 if(changed||oiWidthClock!==Math.floor(now/STEPS[interval])){oiWidths=oiWidthByBar(samples,STEPS[interval],now);oiWidthClock=Math.floor(now/STEPS[interval]);oiAppliedSamples=samples;}
 if(samples.length)host.dataset.oiFirstDataMs??=String(Math.round(performance.now()));
 host.dataset.oiLoadPhase=source;if(source==='tail'||source==='history')delete host.dataset.oiError;
 if(changed){geometryOiRevision++;if(cache?.interval===interval)render(false);}
}
function handleOiLoadState({interval,phase,error}){
 if($('interval').value!==interval||oiStamp!==interval)return;
 $('chart').dataset.oiLoadPhase=phase;
 if(phase==='error')$('chart').dataset.oiError=error?.message??'OI unavailable';
}
function refreshOiWidths(interval){
 if(!STEPS[interval])return;
 if(oiStamp!==interval){oiStamp=interval;oiWidths=new Map();oiAppliedSamples=[];oiWidthClock=-1;delete $('chart').dataset.oiFirstDataMs;$('chart').dataset.oiLoadStartedMs=String(Math.round(performance.now()));}
 return oiFastLoader.start(interval);
}

function scheduleAbaBandColors(){
  if(abaBandFrame)return;
  abaBandFrame=requestAnimationFrame(()=>{abaBandFrame=0;updateAbaBandColors();});
}
const WLR_INVERSE_CORR_WINDOW=24,WLR_INVERSE_CORR_DEFAULT=-.70;
function wlrBandColor(field,slope,muted,enabled=true){
  if(!enabled)return 'rgba(145,165,189,.35)';
  if(field==='lower'&&slope>0)return muted?'rgba(8,232,169,.55)':'#08e8a9';
  if(field==='upper'&&slope<0)return muted?'rgba(255,65,99,.55)':'#ff4163';
  return 'rgba(145,165,189,.35)';
}
function rollingInverseReturnCorrelation(spyBars,qqqBars,step,window=WLR_INVERSE_CORR_WINDOW){
  const qqqByTime=new Map(qqqBars.map(bar=>[bar.t,bar])),out=new Map(),history=[];
  let previousTime=null,previousSpy=null,previousQqq=null;
  for(const spy of spyBars){
    const qqq=qqqByTime.get(spy.t);
    if(!qqq||!Number.isFinite(spy.c)||!Number.isFinite(qqq.c)||spy.c<=0||qqq.c<=0){history.length=0;previousTime=null;previousSpy=null;previousQqq=null;continue;}
    if(previousTime!==null&&spy.t-previousTime!==step){history.length=0;previousTime=null;previousSpy=null;previousQqq=null;}
    if(previousTime!==null){history.push({t:spy.t,spy:spy.c/previousSpy-1,qqq:qqq.c/previousQqq-1});if(history.length>window)history.shift();}
    if(history.length===window){
      const meanSpy=history.reduce((sum,row)=>sum+row.spy,0)/window,meanQqq=history.reduce((sum,row)=>sum+row.qqq,0)/window;
      let covariance=0,varianceSpy=0,varianceQqq=0;
      for(const row of history){const ds=row.spy-meanSpy,dq=row.qqq-meanQqq;covariance+=ds*dq;varianceSpy+=ds*ds;varianceQqq+=dq*dq;}
      const denominator=Math.sqrt(varianceSpy*varianceQqq);if(denominator>0)out.set(spy.t,covariance/denominator);
    }
    previousTime=spy.t;previousSpy=spy.c;previousQqq=qqq.c;
  }
  return out;
}
function renkoGroups(symbol,step,now,settings,stableSpy,visibleFrom){
  const source=chartSource?.[symbol];
  if(!source?.length||!Number.isFinite(visibleFrom))return [];
  // Renko uses prior WLR closes and fits only closed candles.
  const key=[symbol,step,Math.floor(now/step),cache.days,visibleFrom,settings?.brickMode,settings?.brickAtr].join('|');
  const previous=renkoInputs;
  if(previous?.key===key&&previous.source.length===source.length&&source.every((bar,index)=>{
    const old=previous.source[index];
    return old.t===bar.t&&(bar.t+step>now||old===bar||
      (old.o===bar.o&&old.h===bar.h&&old.l===bar.l&&old.c===bar.c));
  }))return previous.groups;
  const candles=source.filter(row=>row.t>=renkoHistoryStart(now,cache.days,step));
  const bands=weightedPriceBands(candles,step),atrByTime=priorBandAtr(candles,step);
  const groups=angleBandSegments(bands,{step,now,candles,atrByTime,...settings,stableSpy,visibleFrom});
  renkoInputs={source,key,groups};
  return groups;
}
function updateAbaBandColors(){
  if(!series.priceUpper||!series.priceLower)return;
  const bands=[...priceBandMap.values()],mode=$('wlr-band-shape')?.value??'original',step=STEPS[$('interval').value];
  const visible=$('price-bands').checked,angleMode=mode===WLR_ANGLE_MODE;
  const showReference=$('wlr-angle-reference')?.checked??true;
  const now=cache?.serverTime??Date.now()+serverOffsetMs;
  const candles=rows[$('symbol').value]??[];
  const atrByTime=mode==='original'||angleMode?undefined:priorBandAtr(candles,step);
  const shaped=shapeWlrBands(bands,{mode:angleMode?'original':mode,step,now,atrByTime});
  const brickSettings=wlrBandShapeControl?.brickSettings();
  const stableSpy=$('symbol').value==='SPYUSDT'&&$('interval').value==='15m';
  const angle=angleMode&&visible?renkoGroups($('symbol').value,step,now,brickSettings,stableSpy,candles[0]?.t):[];
  wlrBandShapeControl?.updateBrickReadout(angle.at(-1)?.brickAtr);
  const wlrBandColors=$('wlr-band-colors')?.checked??true,followSpyV=$('wlr-band-spy-v-colors')?.checked??false,inverseMode=$('wlr-band-inverse-correlation-colors')?.checked??false,inverseThreshold=Number($('wlr-band-inverse-correlation-threshold')?.value??WLR_INVERSE_CORR_DEFAULT);
  const bandColor=(field,r)=>!wlrBandColors?'rgba(145,165,189,.35)':inverseMode&&wlrInverseCorrelationMap.get(r.t)<=inverseThreshold?'#f6c85f':followSpyV?(spyBodyColorMap.get(r.t)??'#68778a'):wlrBandColor(field,r.slope,false,true);
  const angleColor=(field,row)=>{
    const color=bandColor(field,row);
    return color==='rgba(145,165,189,.35)'?'rgba(145,165,189,.82)':color;
  };
  const lockPrice=$('wlr-angle-lock-price-v2')?.checked===true;
  const projectionButton=$('wlr-projection-mode');
  if(projectionButton){
    projectionButton.hidden=!(angleMode&&visible);
    projectionButton.style.display=angleMode&&visible?'':'none';
    projectionButton.textContent=lockPrice?'WLR: KHÓA GIÁ':'WLR: 45°';
    projectionButton.setAttribute('aria-pressed',String(lockPrice));
  }
  wlrAngleLayer?.update(angle,angleColor,lockPrice);
  $('chart').dataset.wlrAngleProjection=lockPrice?'fixed-price':'screen-45';
  const context=[$('symbol').value,$('interval').value,$('wlr-soft-colors').checked,mode,wlrBandColors,followSpyV,inverseMode,inverseThreshold].join('|');
  for(const [name,field] of [['priceUpper','upper'],['priceLower','lower']]){
    const color=angleMode?()=> 'rgba(145,165,189,.42)':r=>bandColor(field,r);
    setOptions(series[name],{visible:visible&&(!angleMode||showReference),lineWidth:angleMode?1:2,lineStyle:angleMode||mode==='original'?L.LineStyle.Dashed:L.LineStyle.Solid});
    writeSeries(name,series[name],wlrBandPlotData(shaped.rows,field,{step,color}),context);
    const showPreview=mode!=='original'&&!angleMode;
    setOptions(series[name+'Preview'],{visible:visible&&showPreview});
    if(showPreview)writeSeries(name+'Preview',series[name+'Preview'],wlrBandPlotData(shaped.rows,field,{step,color,preview:true}),context);
  }
  const dataset=$('chart').dataset;
  dataset.wlrBandShape=mode;
  dataset.wlrBandLockedSegments=String(angleMode?angle.reduce((count,group)=>count+group.segments.filter(segment=>segment.confirmedAt!==null).length,0):shaped.segments.length);
  dataset.wlrBandAngleSegments=String(angle.reduce((count,group)=>count+group.segments.length,0));
  dataset.wlrBandInverseCorrModel='pearson-close-return-window24';
  dataset.wlrBandInverseCorrThreshold=String(inverseThreshold);
  dataset.wlrBandInverseCorrSamples=String([...wlrInverseCorrelationMap.values()].filter(value=>value<=inverseThreshold).length);
}


function scheduleDaySeparators(){if(dayFrame)return;dayFrame=requestAnimationFrame(()=>{dayFrame=requestAnimationFrame(()=>{dayFrame=0;drawDaySeparators();});});}

function syncColorStripButton(){
  const on=$('h1-color-strip-toggle')?.checked!==false,button=$('h1-color-strip-mode'),label=$('h1-color-strip-label'),canvas=$('h1-h4-age-strip');
  if(button){button.setAttribute('aria-pressed',String(on));if(label)label.textContent='Hộp màu: '+(on?'BẬT':'TẮT');}
  if(canvas){canvas.style.display=on?'':'none';canvas.hidden=!on;}
  if($('chart'))$('chart').dataset.h1ColorStrip=on?'on':'off';
}
function scheduleH1H4Strip(){h1ScoreLayer?.schedule();if(h1H4StripFrame)return;h1H4StripFrame=requestAnimationFrame(()=>{h1H4StripFrame=0;drawH1H4Strip();});}
function drawH1H4Strip(){
  const canvas=$('h1-h4-age-strip'),host=$('chart');if(!canvas||!host)return;
  const width=host.clientWidth,height=host.clientHeight,dpr=window.devicePixelRatio||1,bitmapWidth=Math.round(width*dpr),bitmapHeight=Math.round(height*dpr);
  if(canvas.width!==bitmapWidth||canvas.height!==bitmapHeight){canvas.width=bitmapWidth;canvas.height=bitmapHeight;}
  const context=canvas.getContext('2d');context.setTransform(dpr,0,0,dpr,0,0);context.clearRect(0,0,width,height);
  syncColorStripButton();
  const interval=$('interval').value,showStrip=$('h1-color-strip-toggle')?.checked!==false,active=showStrip&&$('symbol').value==='SPYUSDT'&&['15m','1h'].includes(interval)&&$('candle-h1-box-color')?.checked;
  canvas.dataset.mode=active?'active':'off';canvas.dataset.states=String(h1CandleMap.size);canvas.dataset.structureStates=String(h1H4CandleMap.size);canvas.dataset.colorSource='H1';canvas.dataset.visibleBars='0';canvas.dataset.previewBars='0';
  canvas.setAttribute('aria-label',active?'Dải màu phía trên pane C Taker NF: giữ nguyên hình dáng và các ô H1 của dải cũ, nhưng màu lấy từ Hộp H1; viền vàng là H1 XEM TRƯỚC.':'Dải màu Hộp H1 hiển thị trên chart SPY M15 hoặc H1 khi bật màu hộp.');
  if(!showStrip){canvas.setAttribute('aria-label','Dải hộp màu H1/H4 đã tắt.');positionFixedPaneReadouts();return;}
  const paneIndex=series.COMPOSITE.getPane().paneIndex(),bounds=paneBounds(paneIndex);
  if(!bounds)return;
  const scaleWidth=chart.priceScale('right',paneIndex)?.width?.()??56,right=Math.max(0,width-scaleWidth),stripHeight=10,y=Math.round(bounds.top);
  canvas.dataset.paneTop=String(bounds.top);canvas.dataset.stripTop=String(y);canvas.dataset.alignment='taker-nf-pane-top';
  if(right<8||y<0)return;
  const timeScale=chart.timeScale(),fallbackSpacing=Math.max(1,Number(timeScale.options?.().barSpacing)||6);
  const chartTimes=(rows.SPYUSDT??[]).map(row=>row.t);
  let visibleBars=0,previewBars=0;
  if(active&&h1H4CandleMap.size&&h1CandleMap.size){
  context.save();context.beginPath();context.rect(0,y,right,Math.min(stripHeight,bounds.height));context.clip();
  context.fillStyle='rgba(9,17,29,.88)';context.fillRect(0,y,right,stripHeight);
  const times=[...h1H4CandleMap.keys()].sort((x,y)=>x-y);
  let previousBlock=null;
  for(let i=0;i<times.length;i++){
    const time=times[i],state=h1H4CandleMap.get(time),colorState=h1CandleMap.get(time);
    const cell=h1StripCell(time,chartTimes,t=>timeScale.timeToCoordinate(t),fallbackSpacing);
    if(!cell)continue;
    const {x,width:cellWidth}=cell;if(x+cellWidth<0||x>right)continue;
    const color=h1BoxCandlePalette(null,colorState??{direction:0,quality:0});context.fillStyle=color.body;context.fillRect(x,y,cellWidth,stripHeight);
    if(colorState?.preview){context.strokeStyle='#f6c85f';context.lineWidth=1;context.strokeRect(x+.5,y+.5,Math.max(0,cellWidth-1),stripHeight-1);previewBars++;}
    if((state?.blockStart===time||(previousBlock!==null&&state?.blockStart!==previousBlock))&&x>=0&&x<=right){context.fillStyle='#ffffff';context.fillRect(Math.round(x)-1,y-1,3,stripHeight+2);}
    previousBlock=state?.blockStart;visibleBars++;
  }
  context.restore();
  }
  canvas.dataset.visibleBars=String(visibleBars);canvas.dataset.previewBars=String(previewBars);
  positionFixedPaneReadouts();
  canvas.setAttribute('aria-label',`Dải màu phía trên pane C Taker NF: ${visibleBars} ô H1 đang hiển thị, màu lấy từ Hộp H1; chart ${interval==='15m'?'M15':'H1'}, ${previewBars} ô XEM TRƯỚC viền vàng · ${isChartLive()?'LIVE':'DELAYED'}. Dải bám sát mép trên pane C Taker NF; kích thước ô và vạch phân nhóm H4 giữ như dải cũ.`);
}




let h1StatusFrame=0;
function scheduleH1Status(){
 if(h1StatusFrame)return;
 h1StatusFrame=requestAnimationFrame(()=>{
  h1StatusFrame=0;
  positionH1Status();
 });
}
function positionH1Status(){
 const row=$('h1-cvd-status-row'),paneHeight=chart?.panes?.()[0]?.getHeight?.();
 if(!row||row.hidden||!Number.isFinite(paneHeight))return;
 const bar=(rows[$('symbol').value]??[]).at(-1),scale=chart.timeScale();
 const axis=chart.priceScale('right',0)?.width?.()??58,leftAxis=chart.priceScale('left',0)?.width?.()??0;
 const plotWidth=scale.width?.()??($('chart').clientWidth-axis-leftAxis);
 const x=bar?scale.timeToCoordinate(bar.t/1000):null,y=bar?price.priceToCoordinate(bar.l):null;
 // Hide the badge when its corresponding candle is out of view.
 if(!Number.isFinite(x)||!Number.isFinite(y)||x<0||x>plotWidth||y<0||y>paneHeight){
   row.style.visibility='hidden';return;
 }
 row.style.visibility='visible';
 row.style.right='auto';
 row.style.maxWidth=plotWidth+'px';
 const rect=row.getBoundingClientRect(),w=Math.ceil(rect.width),h=Math.ceil(rect.height);
 const left=leftAxis+Math.max(3,Math.min(plotWidth-w-3,x-w/2));
 // Use the very bottom of the price pane instead of clamping upwards into candles.
 const top=Math.max(4,paneHeight-h-3);
 const insideLeft=left-leftAxis,insideRight=insideLeft+w;
 // A manually zoomed price scale may put a wick in the bottom strip: never cover it.
 const nearby=(rows[$('symbol').value]??[]).slice(-Math.ceil((w+plotWidth)/Math.max(.5,scale.options?.().barSpacing??6))-4);
 const blocked=nearby.some(b=>{
   const bx=scale.timeToCoordinate(b.t/1000);
   if(!Number.isFinite(bx)||bx<insideLeft-5||bx>insideRight+5)return false;
   const by=price.priceToCoordinate(b.l);
   return Number.isFinite(by)&&by+7>top;
 });
 if(y+7>top||blocked){row.style.visibility='hidden';row.dataset.anchorMode='waiting-clearance';return;}
 row.style.left=left+'px';row.style.top=top+'px';
 row.dataset.anchorMode='live-candle-bottom';
}
function currentH1TrendAge(){
  const source=$('interval').value==='1h'?h1ReadoutMap:h1CandleMap;
  const blocks=new Map();for(const state of source.values()){if(!Number.isFinite(state.blockStart))continue;const old=blocks.get(state.blockStart);if(!old||state.t>old.t)blocks.set(state.blockStart,state);}
  let direction=0,ageH1=0,dayKey=null,latest=null;
  for(const state of [...blocks.values()].sort((a,b)=>a.blockStart-b.blockStart)){
    if(dayKey!==state.dayKey){dayKey=state.dayKey;direction=0;ageH1=0;}
    if(state.direction===0){direction=0;ageH1=0;}
    else if(state.direction===direction){ageH1++;}
    else{direction=state.direction;ageH1=1;}
    latest={...state,ageH1};
  }
  // At the beginning of a new hour keep the last completed H1 until the first M15 closes; do not display an old archive as current.
  const now=Date.now()+serverOffsetMs,hour=Math.floor(now/STEPS['1h'])*STEPS['1h'];
  return latest&&latest.blockStart>=hour-STEPS['1h']&&latest.blockStart<=hour?latest:null;
}
function updateH1TrendAgeReadout(){
  let row=$('h1-cvd-status-row');
  if(!row){row=document.createElement('div');row.id='h1-cvd-status-row';row.setAttribute('role','group');row.setAttribute('aria-label','SPY V khung đối chiếu và đồng hồ nến');$('chart').append(row);}
  let node=$('h1-trend-age-readout');
  if(!node){
    node=document.createElement('span');node.id='h1-trend-age-readout';
    const other=document.createElement('span');other.id='cross-spy-v';other.className='cross-spy-v';node.append(other);
    const age=document.createElement('span');age.id='h1-trend-age-text';node.append(age);
    const countdown=document.createElement('span');countdown.id='h1-candle-countdown';countdown.setAttribute('aria-live','off');node.append(countdown);
    row.append(node);
  }
  const visible=$('symbol').value==='SPYUSDT'&&['15m','1h'].includes($('interval').value);row.hidden=!visible;if(!visible)return;
  const state=currentH1TrendAge(),direction=state?.direction??0,word=direction>0?'↑':direction<0?'↓':'WAIT';
  $('h1-trend-age-text').hidden=false;
  $('h1-trend-age-text').textContent=state?`${word} ${state.ageH1} H1`:'H1 · WAIT';
  node.className=direction>0?'up':direction<0?'down':'wait';
  node.dataset.h1Direction=String(direction);node.dataset.h1State=state?(state.preview?'preview':'closed'):'waiting';
  $('h1-trend-age-text').style.color=state?(direction>0?'#69efc0':direction<0?'#ff93a9':'#c6d1df'):'#c6d1df';
  node.title=$('h1-trend-age-text').textContent+'. Hộp H1 đếm các hộp H1 liên tiếp cùng màu với nến: xanh ↑, đỏ ↓, xám WAIT. Đổi màu hoặc sang ngày New York mới sẽ đặt lại tuổi. Màu H1 lấy từ các nến M15, không phải hộp H4. XEM TRƯỚC gồm hộp H1 đang hình thành và có thể đổi màu. Đồng hồ là thời gian đến hết giờ H1 hiện tại, không xác nhận dữ liệu LIVE.';
  updateCrossSpyVReadout();void refreshCrossSpyV();updateH1CandleCountdown();scheduleH1Status();
}
function updateH1CandleCountdown(){
  const node=$('h1-candle-countdown'),frame='1h',show=!!otherSpyFrame();
  if(!node)return;node.hidden=!show;if(!show)return;
  const step=STEPS[frame],serverNow=Date.now()+serverOffsetMs,remaining=Math.max(0,(Math.floor(serverNow/step)+1)*step-serverNow),seconds=Math.ceil(remaining/1000),minutes=Math.floor(seconds/60),rest=seconds%60;
  const label=`${frame==='1h'?'H1':'M15'} ${String(minutes).padStart(2,'0')}:${String(rest).padStart(2,'0')}`;
  if(node.textContent!==label){
    node.textContent=label;
    node.setAttribute('aria-label',`Nến ${frame==='1h'?'H1':'M15'} đóng sau ${minutes} phút ${rest} giây`);
  }
}
function updateCandleCountdown(){
  updateH1CandleCountdown();scheduleH1Status();
  const node=$('candle-countdown'),bar=(rows.SPYUSDT??[]).at(-1),show=$('interval').value==='15m'&&$('symbol').value==='SPYUSDT';
  if(!node||!show||!bar){if(node)node.style.display='none';return;}
  node.style.display='block';
  const serverNow=Date.now()+serverOffsetMs,remaining=Math.max(0,bar.end+1-serverNow),seconds=Math.ceil(remaining/1000);
  const minutes=Math.floor(seconds/60),rest=seconds%60;
  const label=`${String(minutes).padStart(2,'0')}:${String(rest).padStart(2,'0')}`;
  if(node.textContent!==label)node.textContent=label;
  node.className=remaining>0?'':'missing';
  const y=price.priceToCoordinate(bar.c),paneHeight=chart?.panes?.()[0]?.getHeight?.();
  node.style.right='2ch';node.style.width='auto';
  if(Number.isFinite(y)&&Number.isFinite(paneHeight))node.style.top=`${Math.max(2,Math.min(paneHeight-node.offsetHeight-2,y+11))}px`;
}

// Native Binance candles of the opposite timeframe. Use the same history window,
 // body-volume EWMA and RTH mapping as the price candle colors.
const crossSpyFrames=new Map();
// Hedge always uses native SPY M15, even when the price chart is H1.
const hedgeM15Feed={bars:[],at:0,updatedAt:0,attempt:0,pending:false,error:false,phase:''};
let hedgeMerge={cross:null,recent:null,crossNewest:false,bars:[]};
function hedgeM15Context(){
  const step=STEPS['15m'],now=Date.now()+serverOffsetMs;
  if($('interval').value==='15m'&&cache?.interval==='15m'){
    return {hedgeBars:cache.SPYUSDT??[],hedgeStep:step,hedgeLive:isChartLive(),hedgeUpdatedAt:cache.serverTime};
  }
  const cross=crossSpyFrames.get(otherSpyKey('15m')),feed=hedgeM15Feed;
  const older=cross?.bars??null,recent=feed.bars,crossNewest=(cross?.at??0)>feed.at;
  if(hedgeMerge.cross!==older||hedgeMerge.recent!==recent||hedgeMerge.crossNewest!==crossNewest){
    const merged=new Map();
    for(const group of crossNewest?[recent,older]:[older,recent])for(const b of group??[])merged.set(b.t,b);
    hedgeMerge={cross:older,recent,crossNewest,bars:[...merged.values()].sort((a,b)=>a.t-b.t)};
  }
  const active=crossNewest?cross:feed,last=active?.bars?.at(-1);
  const updatedAt=crossNewest?(cross?.at??0)+serverOffsetMs:feed.updatedAt;
  const live=!active?.error&&Date.now()-(active?.at??0)<15000&&last?.t===Math.floor(now/step)*step;
  return {hedgeBars:hedgeMerge.bars,hedgeStep:step,hedgeLive:Boolean(live),hedgeUpdatedAt:updatedAt};
}
async function refreshHedgeM15(){
  const now=Date.now()+serverOffsetMs;
  if(document.hidden||$('symbol').value!=='SPYUSDT'||$('interval').value==='15m'||!gexLayer?.needsHedgeM15?.(now))return;
  const feed=hedgeM15Feed,wall=Date.now(),clock=nfNy(now),trading=tradingDay(clock.day);
  const phase=clock.day+':'+(!trading?'OFF':clock.minute<570?'PRE':clock.minute<closeMinute(clock.day)?'RTH':'POST');
  const livePhase=trading&&clock.minute>=570&&clock.minute<closeMinute(clock.day)&&gexLayer.needsHedgeM15(now,true);
  if(feed.pending||wall-feed.attempt<(feed.error?15000:3000)||(!livePhase&&feed.phase===phase&&!feed.error))return;
  feed.pending=true;feed.attempt=wall;
  try{
    const step=STEPS['15m'],limit=feed.bars.length&&wall-feed.at<step*2?3:100;
    const raw=await getJSON('/fapi/v1/klines?symbol=SPYUSDT&interval=15m&limit='+limit);
    if(!Array.isArray(raw))throw Error('Kline M15 không hợp lệ');
    const received=Date.now()+serverOffsetMs,fresh=parseKlines(raw,received,step,{includeOpen:true});
    if(!fresh.length)throw Error('Chưa có nến M15');
    const merged=new Map(feed.bars.map(b=>[b.t,b]));for(const b of fresh)merged.set(b.t,b);
    feed.bars=[...merged.values()].sort((a,b)=>a.t-b.t).slice(-192);
    feed.at=Date.now();feed.updatedAt=received;feed.phase=phase;feed.error=false;
  }catch{feed.error=true;}finally{feed.pending=false;gexLayer?.refreshHedge?.();}
}

function otherSpyFrame(){
  if($('symbol').value!=='SPYUSDT')return null;
  return $('interval').value==='15m'?'1h':$('interval').value==='1h'?'15m':null;
}
function otherSpyKey(frame){return frame+':'+$('days').value;}
function updateCrossSpyVReadout(){
  const node=$('cross-spy-v'),frame=otherSpyFrame();if(!node||!frame)return;
  const state=crossSpyFrames.get(otherSpyKey(frame)),now=Date.now()+serverOffsetMs,step=STEPS[frame],current=Math.floor(now/step)*step;
  const fresh=isChartLive()&&state?.at&&Date.now()-state.at<30000&&state.row?.t===current&&!state.error;
  const value=fresh?state.row.adjusted:null,valid=Number.isFinite(value),name=frame==='1h'?'H1':'M15';
  node.textContent='V '+name+' '+(valid?(value>0?'↑':value<0?'↓':'·'):'—');
  node.style.color=spyVSignColor(value);
  node.title='SPY V thân nến '+name+' · EWMA cố định (half-life 2) · '+(valid?'Strength '+signed(value)+' · nến LIVE đang chạy':fresh?'Chưa đủ lịch sử tính Strength':'Chờ dữ liệu LIVE hoặc dữ liệu đã cũ')+'. Màu giống bộ tô nến chart, không phải dấu thân giá hay ΔOI.';
  node.setAttribute('aria-label',node.title);
  node.dataset.frame=frame;node.dataset.state=valid?'live':fresh?'warmup':'waiting';
}
async function refreshCrossSpyV(){
  const frame=otherSpyFrame();if(!frame||document.hidden||!isChartLive()||cache?.interval!==$('interval').value)return;
  const key=otherSpyKey(frame),days=Number($('days').value),step=STEPS[frame],now=Date.now()+serverOffsetMs;
  let state=crossSpyFrames.get(key);if(!state){state={bars:[],attempt:0};crossSpyFrames.set(key,state);}
  if(state.pending||Date.now()-state.attempt<(state.error?30000:10000))return;
  state.attempt=Date.now();state.pending=true;
  try{
    const cutoff=Math.floor((now-days*86400000)/step)*step;
    const kept=state.bars.filter(x=>x.t>=cutoff&&x.end<now).slice(0,-1);
    const first=kept.length?kept.at(-1).t+step:cutoff;
    const requests=[];
    for(let from=first;from<=now;from+=1000*step){
      const to=Math.min(now,from+1000*step-1),limit=Math.min(1000,Math.floor((to-from)/step)+1);
      requests.push(getJSON('/fapi/v1/klines?symbol=SPYUSDT&interval='+frame+'&limit='+limit+'&startTime='+from+'&endTime='+to));
    }
    const pages=await Promise.all(requests);
    if(pages.some(p=>!Array.isArray(p)))throw Error('Kline không hợp lệ');
    const fresh=parseKlines(pages.flat(),now,step,{includeOpen:true});
    if(!fresh.length)throw Error('Chưa có nến');
    const merged=new Map(kept.map(x=>[x.t,x]));for(const bar of fresh)merged.set(bar.t,bar);
    const bars=[...merged.values()].filter(x=>x.t>=cutoff).sort((a,b)=>a.t-b.t);
    const bodyBars=bars.map(bar=>({...bar,v:Math.abs(bar.c-bar.o)}));
    state.row=analyze(bodyBars,step,{strength:calculateVolumeStrength(bodyBars,step,{halfLife:2})}).at(-1);
    state.bars=bars;state.at=Date.now();state.error=false;
  }catch{state.error=true;}finally{state.pending=false;updateCrossSpyVReadout();}
}
function drawDaySeparators(){
  const canvas=$('day-separators'),host=$('chart'),width=host.clientWidth,height=host.clientHeight,dpr=window.devicePixelRatio||1;
  const bitmapWidth=Math.round(width*dpr),bitmapHeight=Math.round(height*dpr);if(canvas.width!==bitmapWidth||canvas.height!==bitmapHeight){canvas.width=bitmapWidth;canvas.height=bitmapHeight;}
  const context=canvas.getContext('2d');context.setTransform(dpr,0,0,dpr,0,0);context.clearRect(0,0,width,height);
  canvas.dataset.count=String(dayBoundaries.length);
  if(!$('markers').checked||!dayBoundaries.length)return;
  const scaleWidth=chart.priceScale('right',0)?.width?.()??56,right=width-scaleWidth,bottom=height-26;
  context.save();context.strokeStyle='rgba(126,154,188,.38)';context.lineWidth=1;
  for(const time of dayBoundaries){
    const x=chart.timeScale().timeToCoordinate(time/1000);if(!Number.isFinite(x)||x<0||x>right)continue;
    const crisp=Math.round(x)+.5;context.beginPath();context.moveTo(crisp,0);context.lineTo(crisp,bottom);context.stroke();
  }
  context.restore();
}

function render(fit=false){
  const renderStarted=performance.now();
  const p=rows[$('symbol').value]??[];
  tpoLayer?.update();
  gexLayer?.update();
  const h1BoxColor=$('candle-h1-box-color')?.checked&&$('symbol').value==='SPYUSDT'&&$('interval').value==='1h',h1BoxKey=h1BoxColor?studyResultKey:'off';
  const h1StyleEnabled=usesH1WlrStyle();
  displayVolumeStrengthRows=volumeStrengthRows;
  $('chart').dataset.spyVolumeH1Smooth='off';
  $('chart').dataset.spyBodySmoothing='ewma-fixed';
  $('chart').dataset.spyBodyEwmaAlpha=String(1-2**(-.5));
  const seriesContext=[h1StyleEnabled,h1StyleEnabled?studyResultKey:'off',$('symbol').value,$('interval').value,$('signal').value,$('days').value,h1BoxColor,h1BoxKey,$('phase-width').checked,$('wlr-soft-colors').checked].join('|');
  dayBoundaries=dayBoundaryTimes(p);
  exposureAnchorTime=p.at(-1)?.t??null;
  const closedBefore=cache?.serverTime??Infinity;
  const wlrVolumeStrengthMap=usesH1WlrStyle()?new Map():volumeStrengthMap;
  $('chart').dataset.wlrVolumeSource='spy-v-original';
  setOptions(price,{priceFormat:$('symbol').value==='SPYUSDT'?{type:'price',precision:1,minMove:.1}:{type:'price',precision:2,minMove:.01}});
  const symbol=$('symbol').value,interval=$('interval').value,step=STEPS[interval],h1Wlr=h1StyleEnabled;
  if(candleRenderInputs?.rows!==rows||candleRenderInputs.symbol!==symbol||candleRenderInputs.step!==step){
    const priceBands=weightedPriceBands(p,step);
    const bodyBars=(cache?.SPYUSDT??[]).map(bar=>({...bar,v:Math.abs(bar.c-bar.o)}));
    // Fixed SPY-body EWMA half-life used by candle colors, OI, and TK V2.
    const bodyVolumeRows=bodyBars.length?analyze(bodyBars,step,{strength:calculateVolumeStrength(bodyBars,step,{halfLife:2})}):[];
    candleRenderInputs={rows,symbol,step,priceBands,priceBandMap:new Map(priceBands.map(x=>[x.t,x])),
      correlation:rollingInverseReturnCorrelation(rows.SPYUSDT??[],rows.QQQUSDT??[],step),bodyVolumeRows,
      bodyVolumeByTime:new Map(bodyVolumeRows.map(row=>[row.t,row])),
      bodyColors:new Map(bodyVolumeRows.map(row=>[row.t,spyVSignColor(row.adjusted)]))};
  }
  const {priceBands,bodyVolumeRows,bodyVolumeByTime}=candleRenderInputs;
  const trendThickness=h1Wlr?new Map():new Map(wlrSlopeThickness(p,maps.COMPOSITE??new Map(),wlrVolumeStrengthMap,{step:STEPS[$('interval').value],closedBefore}).map(x=>[x.t,x]));
  priceBandMap=candleRenderInputs.priceBandMap;
  wlrInverseCorrelationMap=candleRenderInputs.correlation;
  spyBodyColorMap=candleRenderInputs.bodyColors;
  const h1ScoreRecords=h1Wlr?(h1ScoreLayer?.getLineScores()??[]):[];
  $('chart').dataset.candleH1BoxColor=h1BoxColor?'active':'off';$('chart').dataset.candleH1BoxPreviewBars=String([...h1CandleMap.values()].filter(x=>x.preview).length);$('chart').dataset.candleH1BoxStates=String(h1CandleMap.size);
  const gexSignalNow=Date.now()+serverOffsetMs;
  const gexClosedBody=$('symbol').value==='SPYUSDT'&&$('interval').value==='15m'?bodyVolumeRows.findLast(r=>r.t+step<=gexSignalNow):null;
  gexFlowState=gexClosedBody?{spyV:gexClosedBody.adjusted,takerNf:maps.SPYUSDT?.get(gexClosedBody.t)?.net,signalAt:gexClosedBody.t+step}:{};
  const daoV2Source=symbol==='SPYUSDT'&&['15m','1h'].includes(interval);
  const daoV2On=Boolean($('dao-v2-toggle')?.checked)&&daoV2Source;
  const daoV2State=daoV2Source&&(daoV2On||daoV2Stats?.needsContext())?daoV2Cache.get(cache?.SPYUSDT??[],new Map(),{now:cache?.serverTime??Date.now(),adaptive:false,step}):{points:[],last:null};
  daoV2Stats?.setContext({active:daoV2Source,waitingH1:false,step,frame:interval==='1h'?'H1':'M15',bars:cache?.SPYUSDT??[],bodyRows:bodyVolumeRows,points:daoV2State.points,now:cache?.serverTime??Date.now(),source:'SPY V thân nến '+(interval==='1h'?'H1':'M15')+' · Đảo 1 nến · ATR8/14 + P85 theo hướng'});
  daoV2Layer?.setData(daoV2State,daoV2On);
  $('chart').dataset.daoV2=daoV2On?'active':'off';
  $('chart').dataset.daoV2Model=REVERSAL_MODEL;
  $('chart').dataset.daoV2Horizon='1';
  $('chart').dataset.daoV2Points=String(daoV2State.points.length);
  $('chart').dataset.daoV2Preview=String(Boolean(daoV2State.preview));
  $('chart').dataset.daoV2NoNearby=String(daoV2On&&!daoV2State.last);
  const priceData=p.map(x=>{
    const color=spyVSignColor(bodyVolumeByTime.get(x.t)?.adjusted);
    return {time:x.t/1000,open:x.o,high:x.h,low:x.l,close:x.c,color,wickColor:color,borderColor:color};
  });
  writeSeries('price',price,priceData,seriesContext+'|candles');
  priceWedgeLayer?.update({bars:p,step:STEPS[$('interval').value],now:cache?.serverTime??Date.now(),symbol:$('symbol').value,interval:$('interval').value});
  wlrH1StyleMap=new Map((h1Wlr?wlrH1Styles(priceBands,h1ScoreRecords,{now:cache?.serverTime??Date.now(),alignment:'box',boxStates:h1CandleMap,scoreColor:true}):[]).map(x=>[x.t,x]));
  wlrThicknessMap=trendThickness;const currentThickness=trendThickness.get(p.at(-1)?.t);$('chart').dataset.wlrThicknessModel='slope-r2-flow-noise';$('chart').dataset.wlrThicknessMax=String(WLR_SLOPE_DEFAULTS.maxWidth);$('chart').dataset.wlrThicknessTrendWeight=String(WLR_SLOPE_DEFAULTS.trendWeight);$('chart').dataset.wlrThicknessWindow=String(WLR_SLOPE_DEFAULTS.window);$('chart').dataset.wlrThicknessPairs=String(currentThickness?.pairs??0);
  writeSeries('priceMid',series.priceMid,priceLineData(priceBands,maps.COMPOSITE??new Map(),wlrVolumeStrengthMap,trendThickness),seriesContext);
  const spyPane=true,takerSource='SPYUSDT',takerRows=rows[takerSource]??[],paneBodyMode=false,now=cache?.serverTime??0;
  takerNfClusterRows=clusterTakerNf(takerRows,maps[takerSource]??new Map(),bodyVolumeByTime,step,now);
  const weightOn=spyPane&&Boolean($('nf-oi-weight-toggle')?.checked);
  nfOiWeightMap=weightOn?nfOiWeights(takerRows,oiStamp===interval?oiWidths:new Map(),step,cache?Date.now()+serverOffsetMs:0,isChartLive()&&!currentOiLoader.error?currentOiLoader.sample:null):new Map();
  compositePaneRows=paneBodyMode?clusterCandleBody(p,bodyVolumeByTime,step,now):weightOn?clusterTakerNf(takerRows,maps[takerSource]??new Map(),bodyVolumeByTime,step,now,nfOiWeightMap):takerNfClusterRows;
  $('chart').dataset.nfOiWeightMode=weightOn?'on':'off';
  $('chart').dataset.nfOiWeightReady=String([...nfOiWeightMap.values()].filter(x=>x.ready).length);
  const mirrorCompositeNf=!spyPane&&($('composite-nf-mirror')?.checked??false);
  const displayCompositePaneRows=mirrorCompositeNf?compositePaneRows.map(point=>Number.isFinite(point.value)?{...point,value:-point.value,color:point.value>0?'#ff4163':point.value<0?'#08e8a9':'#68778a'}:point):compositePaneRows;
  if(compositePaneFormatMode!==paneBodyMode){
    series.COMPOSITE.applyOptions({priceFormat:{type:'custom',formatter:paneBodyMode?fmt:fmtK}});
    compositePaneFormatMode=paneBodyMode;
  }
  // The pane uses SPY Taker NF even when the price chart is QQQ.
  const absAvailable=['15m','1h'].includes(interval),absOn=absAvailable&&Boolean($('nf-absorption-toggle')?.checked);
  nfAbsorptionMap=absOn&&cache?.interval===interval?nfAbsorption(chartSource?.SPYUSDT??cache.SPYUSDT??[],now,step):new Map();
  const absData=absOn?takerRows.flatMap(b=>{const a=nfAbsorptionMap.get(b.t);return a?[{time:a.time,value:a.value,color:a.color}]:[];}):[];
  const hist=spyPane?displayCompositePaneRows.map(x=>{
    if(!Number.isFinite(x.value))return x;
    const a=nfAbsorptionMap.get(x.time*1000);
    return {...x,color:a?(a.direction>0?'rgba(41,223,245,.32)':'rgba(255,184,77,.32)'):x.value>0?'rgba(39,211,164,.55)':x.value<0?'rgba(255,91,116,.55)':'#68778a'};
  }):displayCompositePaneRows;
  writeSeries('COMPOSITE',series.COMPOSITE,hist,seriesContext+'|'+takerSource+'|body:'+paneBodyMode+'|spy-v-clusters|mirror:'+mirrorCompositeNf+'|oi-weight:'+weightOn+'|abs:'+absOn);
  writeSeries('NFABS',series.NFABS,absData,seriesContext+'|abs:'+absOn);
  $('chart').dataset.nfAbsorptionPane=String(series.NFABS.getPane().paneIndex());
  $('chart').dataset.nfAbsorptionMode=absOn?'on':'off';
  $('chart').dataset.nfAbsorptionFrame=interval;
  $('chart').dataset.nfAbsorptionSignals=String(absData.length);
  const absButton=$('nf-absorption-mode');
  if(absButton){absButton.style.display=absAvailable?'':'none';absButton.setAttribute('aria-pressed',String(absOn));absButton.querySelector('span').textContent='NF hấp thụ: '+(absOn?'BẬT':'TẮT');}

  updateSpyCumLine(spyPane?(rows.SPYUSDT??[]):null,step);
  oiBottomLayer?.update({bars:p,oiByTime:oiWidths,spyVByTime:bodyVolumeByTime,step,now:cache?Date.now()+serverOffsetMs:0,symbol:$('symbol').value,interval:$('interval').value,oiInterval:oiStamp,liveSample:currentOiLoader.error?null:currentOiLoader.sample});
  const oiBarsEnabled=$('oi-candle-bars-toggle')?.checked&&$('symbol').value==='SPYUSDT';
  oiBarState=oiCandleBars(p,spyVolumeDeltaRows,rows.SPYUSDT??[],oiWidths,step,cache?.serverTime??0,{filterPin:$('oi-candle-pin-toggle')?.checked??true,history:true,minOiMultiplier:1,oiPercentile:Number($('oi-delta-percentile')?.value??.62)});
  const boldEnabled=$('oi-bold-candles-toggle')?.checked&&$('symbol').value==='SPYUSDT';
  const boldData=boldEnabled?priceData.filter(x=>oiBarState.points.get(x.time*1000)?.matched).map(x=>({...x,oiKind:oiBarState.points.get(x.time*1000).kind})):[];
  oiBoldCandles.setData(boldData);$('chart').dataset.oiBoldCandlesState=!boldEnabled?'off':oiBarState.gateReady?'ready':'WAIT';$('chart').dataset.oiBoldCandlesCount=String(boldData.length);$('chart').dataset.oiDownIncreaseCount=String(oiBarState.downOiIncrease??0);$('chart').dataset.oiCandleGroups=JSON.stringify(oiBarState.groups);$('chart').dataset.oiThresholdMethod='percentile';$('chart').dataset.oiThresholdPercentile=$('oi-delta-percentile')?.value??'0.62';
  $('chart').dataset.oiCandleBarsState=!oiBarsEnabled?'off':oiBarState.gateReady?'ready':'WAIT';
  $('chart').dataset.oiCandleBarsPane='removed';
  $('chart').dataset.oiCandleBarsMatched=String(oiBarState.matched);$('chart').dataset.oiCandleBarsEligible=String(oiBarState.eligible);
  $('oi-candle-bars-status').textContent=$('symbol').value!=='SPYUSDT'?'ΔOI theo nến · chỉ SPY':!oiBarsEnabled?'ΔOI theo nến':oiBarState.gateReady?`ΔOI theo nến · ${oiBarState.matched}/${oiBarState.eligible} · lịch sử`:oiBarState.eligible?'ΔOI · chờ nền 10 nến':'ΔOI theo nến · WAIT';
  const nfOn=nfSmoothEnabled(),nfWindow=Number($('nf-smooth-window')?.value??4);
  nfSmoothRows=nfOn?compositeNfSmooth(cache?.SPYUSDT??[],{now:cache?.serverTime??Date.now(),strLen:nfWindow}):[];
  nfSmoothMap=new Map(nfSmoothRows.map(x=>[x.t,x]));
  $('chart').dataset.nfSmoothSource='SPY_TAKER_QUOTE';$('chart').dataset.nfSmoothWindow=String(nfWindow);$('chart').dataset.nfSmoothMode=nfOn?'closed-bars-self-adaptive':'off';
  spyBodyDivergenceLayer?.update({bars:cache?.SPYUSDT??[],bodyRows:bodyVolumeRows,symbol:$('symbol').value,interval:$('interval').value,now:cache?.serverTime??Date.now()});
  const scoreLineEnabled=$('h1-score-line-toggle')?.checked&&$('symbol').value==='SPYUSDT'&&$('interval').value==='15m';
  h1ScoreLineState=scoreLineEnabled?buildH1ScoreLine(h1ScoreRecords,{now:cache?.serverTime??Date.now()}):{points:[],preview:[],timeline:[],previewMeta:null};
  $('chart').dataset.h1ScoreLineSource='H1_BOX_SCORE';$('chart').dataset.h1ScoreLinePreview=String(!!h1ScoreLineState.previewMeta);updateH1ScoreLineReadout(inspectedTime);
  let previousDay=null,previousSession=null;
  const markerStep=STEPS[$('interval').value],dayMarkers=p.flatMap(x=>{
    let text=null;
    if(interval==='15m'&&x.session==='RTH'&&previousSession!=='RTH'&&x.t+markerStep<=closedBefore)text='RTH';
    else if(x.day!==previousDay)text=x.day.slice(5);
    previousDay=x.day;previousSession=x.session;
    return text?[{time:x.t/1000,position:'aboveBar',color:text==='RTH'?'#f8bc62':'#788ca5',shape:'circle',text}]:[];
  });
  $('chart').dataset.rthMarkerCount=String(dayMarkers.filter(marker=>marker.text==='RTH').length);
  $('chart').dataset.rthMarkerClosedOnly='true';
  setMarkers(marks,dayMarkers);
  toggle();
  if(fit){if(!applySavedTimeRange(p))fitChart();}
  if(fit)requestAnimationFrame(restoreSavedPriceRanges);
  if(inspectedTime!==null&&!maps[$('symbol').value]?.has(inspectedTime))inspectedTime=null;
  showTooltip(inspectedTime??p.at(-1)?.t);
  requestAnimationFrame(updateCandleCountdown);
  
  scheduleDaySeparators();
  
  scheduleH1H4Strip();
  updateSpyUsdtSessionChange();
  $('export').disabled=!p.length;
  $('chart').dataset.renderMs=String(Math.round(performance.now()-renderStarted));
  if(p.length){$('chart').dataset.chartReady='true';requestAnimationFrame(()=>{$('chart').dataset.firstPaintMs??=String(Math.round(performance.now()));requestStudies();requestStats();});}
}
function spyTakerNdf(bars,step,sessionClose=closeMinute,nyClock=nfNy,isRth=(t,close)=>{const n=nfNy(t);return tradingDay(n.day)&&n.minute>=570&&n.minute<close(n.day);}){
  if(!(step>0))return [];
  let session='',total=0,previous=null;
  const result=[];
  for(const b of (bars??[]).slice(-10000)){
    if(!Number.isFinite(b.t))continue;
    const time=b.t/1000;
    if(!isRth(b.t,sessionClose)){
      session='';total=0;previous=null;result.push({time});continue;
    }
    const {day}=nyClock(b.t);
    if(day!==session||previous!==null&&b.t-previous!==step){total=0;session=day;}
    previous=b.t;
    if(!Number.isFinite(b.net)){total=0;result.push({time});continue;}
    total+=b.net;
    result.push({time,value:total/1e6});
  }
  return result;
}

function splitRthRuns(points,step){
  const runs=[];let run=[],previous=null;
  for(const p of points){
    if(!Number.isFinite(p.value)||(previous!==null&&p.time-previous!==step/1000)){
      if(run.length)runs.push(run);
      run=[];previous=null;
    }
    if(Number.isFinite(p.value)){run.push(p);previous=p.time;}
  }
  if(run.length)runs.push(run);
  return runs;
}


function updateSpyCumLine(bars,step){
  if(spyCumBars===bars&&spyCumStep===step)return;
  spyCumBars=bars;spyCumStep=step;
  spyCumPoints=bars?spyTakerNdf(bars,step):[];
  const runs=splitRthRuns(spyCumPoints,step),latest=runs.pop()??[];
  series.spyCum.setData(latest);
  while(spyCumRuns.length>runs.length)chart.removeSeries(spyCumRuns.pop());
  while(spyCumRuns.length<runs.length)spyCumRuns.push(chart.addSeries(L.BaselineSeries,spyCumOptions,1));
  runs.forEach((run,i)=>spyCumRuns[i].setData(run));
}
function statValue(id,text,color='neutral'){const node=$(id);node.textContent=text;node.className=color;}
function latestStrength(key){const data=rows[key]??[];for(let i=data.length-1;i>=0;i--)if(Number.isFinite(data[i].adjusted))return data[i].adjusted;return null;}
function paneBounds(index){
  const pane=chart?.panes?.()[index],host=$('chart'),element=pane?.getHTMLElement?.();
  if(!host||!element||!host.contains(element))return null;
  const hostRect=host.getBoundingClientRect(),rect=element.getBoundingClientRect();
  if(!Number.isFinite(rect.top)||!(rect.height>0))return null;
  return {top:rect.top-hostRect.top-(host.clientTop||0),height:rect.height};
}
function positionFixedPaneReadouts(){
  const compositeBounds=paneBounds(series.COMPOSITE.getPane().paneIndex());
  const strip=$('h1-h4-age-strip'),stripVisible=strip?.dataset.mode==='active'&&Number(strip.dataset.visibleBars)>0;
  if(compositeBounds)$('composite-flow-fixed').style.top=`${Math.round(compositeBounds.top+(stripVisible?16:6))}px`;
}
function latestFiniteValue(data,key){for(let i=data.length-1;i>=0;i--)if(Number.isFinite(data[i]?.[key]))return data[i][key];return null;}
function updateFixedPaneReadouts(){
  const priceSource=$('symbol').value,spyPane=true,bodyMode=false,takerSource='SPYUSDT',source=bodyMode?priceSource:takerSource,rawValue=latestFiniteValue(compositePaneRows,'value'),mirrored=!spyPane&&($('composite-nf-mirror')?.checked??false),value=Number.isFinite(rawValue)&&mirrored?-rawValue:rawValue;
  const label=bodyMode?`Σ C Thân nến · ${sourceName(source)}`:`Σ C Taker NF · ${sourceName(source)}`,valueText=bodyMode?(Number.isFinite(value)?fmt(value)+' điểm':'—'):(Number.isFinite(value)?fmtK(value):'—'),compositeNode=$('composite-flow-fixed');
  compositeNode.textContent=`${label} ${valueText}`;compositeNode.className=`pane-fixed-readout ${Number.isFinite(value)?value>=0?'positive':'negative':'missing'}`;compositeNode.style.display=$('composite').checked?'block':'none';
  const checkboxLabel=$('composite')?.closest('label'),labelNode=$('composite-pane-label');
  if(labelNode)labelNode.textContent=bodyMode?`C Thân nến Σ · ${sourceName(priceSource)}`:`C Taker NF · ${sourceName(takerSource)}`;
  if(checkboxLabel)checkboxLabel.title=bodyMode?'Tích lũy độ dài thân nến giá (close − open), chia cụm theo dấu SPY V thân nến. Giá live được tính lại theo mỗi lần cập nhật; không cộng trùng.':'Tích lũy Taker NF thô từ Nguồn Strength đang chọn, chia cụm theo dấu SPY V thân nến. Cập nhật nến live; không lọc NF theo hướng giá.';
  $('chart').dataset.compositeStrengthOverlayLabel=bodyMode?'Cumulative signed candle body':'C Taker NF';
  syncCompositePaneModeButton();
  const weightOn=spyPane&&Boolean($('nf-oi-weight-toggle')?.checked),weightButton=$('nf-oi-weight-mode');
  if(weightButton){weightButton.style.display=spyPane?'':'none';weightButton.setAttribute('aria-pressed',String(weightOn));$('nf-oi-weight-label').textContent='NF×ΔOI: '+(weightOn?'BẬT':'TẮT');}
  if(labelNode&&spyPane)labelNode.textContent=weightOn?'C Taker NF SPY × ΔOI':'C Taker NF SPY';
  compositeNode.title=bodyMode?[
    `${label} — tổng thân nến có dấu trong từng cụm SPY V cùng dấu.`,
    'Mỗi nến giá đóng góp close − open; thân tăng cộng, thân giảm trừ, doji bằng 0. Dấu của thân giá tự quyết định dấu đóng góp; dấu SPY V chỉ chia cụm và reset khi đổi dấu, thiếu dữ liệu hoặc có khoảng trống.',
    'Đơn vị điểm giá. Nến live được tính lại từ open tới giá hiện tại mỗi lần tải lại khoảng 3 giây; giá trị có thể đổi chiều trước khi nến đóng.',
    mirrored?'Đang bật gương: đảo dấu và màu hiển thị.':'Gương tắt: hiển thị dấu và màu gốc.'
  ].join('\n'):[
    `${label} — cộng NF có dấu trong từng cụm SPY V thân nến.`,
    `NF(${sourceName(takerSource)}) = taker buy quote − taker sell quote = 2 × taker buy quote − tổng quote volume. Composite = NF(SPY) + NF(QQQ); SPY hoặc QQQ dùng NF riêng theo Nguồn Strength.`,
    'Đơn vị USDT; K = nghìn, M = triệu. Dương: net taker buy; âm: net taker sell. Màu cột theo dấu tổng; scale đối xứng quanh 0.',
    mirrored?'Đang bật gương: đảo dấu và màu hiển thị.':'Gương tắt: hiển thị dấu và màu gốc.',
    'Cộng toàn bộ NF thô, không lọc theo hướng giá. Tích lũy reset khi dấu SPY V đổi, thiếu dữ liệu hoặc có khoảng trống.'
  ].join('\n');
  if(spyPane){
    const last=spyCumPoints.at(-1),rth=Number.isFinite(last?.value),latest=spyCumPoints.findLast(x=>Number.isFinite(x.value));
    const tail=spyCumPoints.slice(-5),delta=tail.length===5&&tail.every((x,i)=>Number.isFinite(x.value)&&(i===0||x.time-tail[i-1].time===spyCumStep/1000))?tail[4].value-tail[0].value:null;
    const weight=nfOiWeightMap.get(rows.SPYUSDT?.at(-1)?.t),weightText=weightOn?' · w'+(weight?.weight??1).toFixed(2)+(weight?.ready?'':' CHỜ OI'):'';
    compositeNode.textContent=(weightOn?'NF×OI ':'NF ')+(Number.isFinite(value)?Math.round(value/1000)+'K':'—')+' · Σ '+(latest?signed(latest.value)+'M':'—')+(rth?(isChartLive()?'':' · CŨ'):' · OFF');
    const details=(weightText?' · '+weightText.trim():'')+(rth&&Number.isFinite(delta)?' · Δ4 '+signed(delta)+'M':'')+(rth?(isChartLive()?' · LIVE':' · CŨ'):' · ngoài RTH');
    compositeNode.title=(weightOn?'Histogram trọng số: Σ(NF mỗi nến × w) trong cụm SPY V. w=1+0,5×tanh(ΔOI/P50 của |ΔOI| 20 nến trước); thiếu/cũ OI hoặc nền 0 thì w=1. Hệ số là chỉ số tương đối, không phải NF thực. '+(weight?'ΔOI '+signed(weight.delta)+' · P50 '+fmt(weight.median)+' · '+weight.reason+' · ':''):'Histogram: C Taker NF SPY theo cụm dấu SPY V (USDT), xanh lá dương / đỏ âm. ')+' Line đậm: tổng NF SPY thô từ đầu RTH, triệu USDT, xanh lá dương / đỏ âm. Hai scale độc lập cùng tâm 0. Δ4 = thay đổi tổng NF trong 4 nến gần nhất, chỉ khi đủ chuỗi RTH; gồm nến đang chạy. Ngoài RTH giữ số phiên gần nhất, không vẽ line. Không cộng trùng nến live.';
    compositeNode.title+=details;
    if($('nf-absorption-toggle')?.checked&&['15m','1h'].includes($('interval').value)){const h1=$('interval').value==='1h';compositeNode.textContent+=' · HT '+($('chart').dataset.nfAbsorptionSignals??'0');compositeNode.title+='\nNF hấp thụ SPY '+(h1?'H1':'M15')+': cyan dương = hấp thụ bán; cam âm = hấp thụ mua. Cột đậm là −NF thô nến tín hiệu; cột C Taker NF tương ứng tô nhạt, giữ nguyên độ cao. Nến RTH đóng, P80 của '+(h1?'30 H1':'120 M15')+' RTH trước, nền khối lượng/biên độ 20 nến đóng cùng khung; không xác nhận bằng sổ lệnh.';}
    if(checkboxLabel)checkboxLabel.title='C Taker NF SPY và line tổng RTH; hai chuỗi dùng nguồn SPY riêng, không phụ thuộc Nguồn Strength. NF×ΔOI chỉ đổi histogram.';
  }
  requestAnimationFrame(positionFixedPaneReadouts);
}
function updatePivotZones(){
  const enabled=$('pivot-zones').checked,node=$('pivot-zone-readout');
  const symbol=$('symbol').value,interval=$('interval').value,key=symbol+'|'+interval;
  const stopRecords=symbol==='SPYUSDT'&&interval==='15m'?(h1ScoreLayer?.getLineScores()??[]):[];
  const accumulation=symbol==='SPYUSDT'&&interval==='15m'?h1AccumulatedStops({price:cache?.SPYUSDT??[],records:stopRecords,now:cache?.serverTime??Date.now()}):{zones:[]};
  const selected={};
  const zones=enabled?[...accumulation.zones]:[];
  const actions=document.querySelector('.chart-actions');
  if(actions&&node.parentElement!==actions)actions.append(node);
  node.hidden=!enabled;
  node.setAttribute('aria-hidden',String(!enabled));node.replaceChildren();
  for(const [kind,prefix,label] of [['resistance','pivotResistance','SL SELL'],['support','pivotSupport','SL BUY']]){
    const lockKey=key+'|'+kind,locked=lockedStops.get(lockKey);
    const zone=enabled?(locked??accumulation[kind]??pivotZoneState[kind]):null;
    const line=series[prefix+'Mid'];if(!line)continue;
    selected[kind]=zone;
    const current=cache?.[symbol]?.at(-1)?.c;
    const distance=zone&&current>0?100*Math.abs(current-zone.level)/current:null;
    setOptions(line,{lineWidth:2,lineStyle:L.LineStyle.Solid,title:label+(locked?' · KHÓA':'')});
    writeSeries(prefix+'Mid',line,zone?[
      {time:zone.start/1000,value:zone.level},
      {time:Math.max(zone.start+STEPS[interval],cache?.[symbol]?.at(-1)?.t??zone.end)/1000,value:zone.level}
    ]:[],String(enabled)+'|'+lockKey+'|'+Boolean(locked));
    if(zone&&!zones.includes(zone))zones.push(zone);
    const button=document.createElement('button');button.type='button';button.disabled=!zone;
    button.dataset.side=kind;
    button.dataset.locked=String(Boolean(locked));
    button.textContent=zone?label+' '+zone.level.toFixed(2):label+' —';
    button.title=zone?(zone.source==='H1'?zone.boxes+' hộp H1 cùng dấu · Tổng |điểm| '+zone.points+' · '+(zone.missing?'Thiếu OI: hộp này tính 75% điểm':'Đủ thành phần'):'Vùng pivot gốc · Điểm '+zone.score+'/100 · '+(zone.oiReady?'Đủ OI':'Thiếu OI'))+' · Cách giá '+distance?.toFixed(2)+'% · SL tham khảo, không phải lượng stop trên sàn. Khóa trong phiên mở trang.':'Chờ vùng H1 tích lũy hoặc pivot đủ mạnh';
    if(zone){button.setAttribute('aria-label',button.textContent+(locked?' · Mở khóa':' · Khóa'));button.setAttribute('aria-pressed',String(Boolean(locked)));}
    button.onclick=()=>{if(locked)lockedStops.delete(lockKey);else lockedStops.set(lockKey,{...zone});updatePivotZones();};node.append(button);
  }
  $('chart').dataset.slH1Zones=String(accumulation.zones.length);
  stopLossBands.setData(zones);
  stopBreakLayer?.update({enabled,symbol,interval,price:cache?.[symbol]??[],selected,records:stopRecords,oiSamples:oiAppliedSamples,h1Colors:[...h1CandleMap.values()],volume:volumeStrengthRows,now:cache?.serverTime??Date.now()});
}

function h1ScoreLineText(asOf){
  const r=h1ScoreLineReading(h1ScoreLineState,asOf);if(!r)return '';
  return r.score===null?'Điểm H1 · thiếu dữ liệu':`H1 gốc ${signed(r.score)} · mượt ${signed(r.smoothed)}${r.preview?' · TẠM 3/4':' · ĐÃ KHÓA'}`;
}
function updateH1ScoreLineReadout(t){
  const node=$('h1-score-line-readout');if(!node)return;
  const enabled=$('h1-score-line-toggle')?.checked&&$('symbol').value==='SPYUSDT'&&$('interval').value==='15m';
  const bar=maps.SPYUSDT?.get(t),asOf=Math.min(cache?.serverTime??Date.now(),bar?.end!==undefined?bar.end+1:t??0),text=enabled&&t!==null?h1ScoreLineText(asOf):'';
  node.hidden=!text;node.style.display=text?'block':'none';node.textContent=text;
}
function updateNfSmoothReadout(t=null){
  const node=$('nf-smooth-readout');if(!node)return;
  const on=nfSmoothEnabled(),now=cache?.serverTime??Date.now(),r=t===null?nfSmoothRows.findLast(x=>x.knownAt<=now):nfSmoothMap.get(t),value=r?.value;
  node.hidden=!on;node.style.display=on?'block':'none';
  node.textContent='SPY NF'+($('nf-smooth-window')?.value??'4')+' '+(Number.isFinite(value)?signed(value):r?.reason==='forming_excluded'?'chờ đóng':'chờ nền');
  node.className='pane-fixed-readout '+(Number.isFinite(value)?value>=0?'positive':'negative':'missing');
  node.title='C Taker NF mượt: NF thật SPY / SMA20(quote volume SPY), cộng '+($('nf-smooth-window')?.value??'4')+' M15 → EWMA tự thích ứng α=0,18–0,60 → chuẩn hóa đối xứng −1…+1 bằng nền 500 điểm. Chỉ nến SPY đã đóng; không lọc theo thân giá, H1 hay OI và không dịch tâm theo phiên. Đây là chỉ số không đơn vị, không phải NF USDT của riêng nến mới nhất. '+(r?'Trạng thái: '+r.reason+(Number.isFinite(r.alpha)?' · α='+r.alpha.toFixed(3):''):'Chưa có dữ liệu.');
}
function nfAbsorptionDetail(t){
 const a=nfAbsorptionMap.get(t);return a&&$('composite').checked?`NF hấp thụ SPY ${$('interval').value==='1h'?'H1':'M15'} · ${a.direction>0?'HẤP THỤ BÁN':'HẤP THỤ MUA'} · NF gốc ${signed(a.net)} USDT · cột hấp thụ ${signed(a.value)} USDT · |NF chuẩn hóa| ${fmt(Math.abs(a.x))} / P80 ${fmt(a.threshold)} · thân/biên ${signed(a.y)} · vị trí đóng ${signed(a.closeLoc)} · NẾN ĐÓNG`:null;
}
function showTooltip(t){
  updateNfSmoothReadout(inspectedTime);
  updateH1ScoreLineReadout(inspectedTime);
  const p=maps[$('symbol').value]?.get(t),record=statsMap.get(t),state=record?.state;
  const time=p?new Date(t).toLocaleString('vi-VN',{timeZone:'America/New_York'})+' ET':'Chưa có dữ liệu';
  const h1Text=$('h1-score-line-toggle')?.checked&&$('symbol').value==='SPYUSDT'&&$('interval').value==='15m'?h1ScoreLineText(Math.min(cache?.serverTime??Date.now(),p?.end!==undefined?p.end+1:t)):'';
  const running=isChartLive()&&p&&p.end>=(cache?.serverTime??Infinity),mode=inspectedTime!==null?'NẾN ĐANG XEM':'MỚI NHẤT';
  if(!state){
    for(const id of ['stat-group','stat-score','stat-pair'])statValue(id,'—');
    for(const id of ['stat-group-note','stat-score-note','stat-pair-note'])$(id).textContent='Chờ đủ Strength và quote volume của SPY/QQQ';
    $('tooltip').textContent=`${mode} · ${time} · Chưa đủ dữ liệu để chấm điểm và thống kê nhóm Strength.${h1Text?' · '+h1Text:''}${nfAbsorptionDetail(t)?' · '+nfAbsorptionDetail(t):''}`;return;
  }
  $('stat-group').replaceChildren(...state.signs.map((s,i)=>{const span=document.createElement('span');span.className=tone(s);span.textContent=`${['S','Q','C'][i]}${signLabel(s)}`;return span;}));
  $('stat-group-note').textContent=`${sourceName($('signal').value)} ${signed(state.value)} · ${state.session}${state.marker?' · ● >0.95':state.extreme?' · <−0.95':''}`;
  statValue('stat-score',state.score===null?'Trung tính':`${state.score}/100`,state.score>=65?'positive':state.score<40?'negative':'neutral');
  $('stat-score-note').textContent=`Mua ${fmt(state.buyShare*100)}% / Bán ${fmt(state.sellShare*100)}% · ${state.flowDirection===0?'Cân bằng':state.flowDirection===state.direction?'Cùng dấu':'Ngược dấu Strength'}`;
  const a=state.alignment;
  statValue('stat-pair',a.detailState, a.detailState==='THUẬN MUA'?'positive':a.detailState==='THUẬN BÁN'?'negative':'neutral');
  $('stat-pair-note').textContent=`NF% mượt · S ${signed(a.smoothSpyNf)} / Q ${signed(a.smoothQqqNf)}`;
  const displayedColorText='Màu nến theo dấu SPY V thân nến; nến đồng thuận OI được tô riêng.';
  const text=[`${mode} · ${time} · ${state.session} · Giá ${sourceName($('symbol').value)}, Strength phân tích ${sourceName($('signal').value)}${running?' · Nến đang chạy: điểm tạm thời, lịch sử so sánh dùng nến đóng':''}`,
    h1Text,
    $('phase-width').checked?(()=>{const x=wlrThicknessMap.get(t);if(x?.model==='h1-box-score')return wlrH1StyleText(x);if(x?.tone)return `Độ dày WLR ${fmt(x.width)}/8 · dốc/σ EWMA ${fmt(x.smoothed)} · ${x.tone} · mô tả sức mạnh hiện tại, không phải xác suất thắng.`;return x?.ready?`Độ dày WLR ${fmt(x.width)}/${WLR_SLOPE_DEFAULTS.maxWidth} · trend 61% / V×C 39% · |dốc|×13/ATR14 ${fmt(x.normalizedSlope)}, R² ${fmt(x.r2)} · đồng thuận dòng tiền ${fmt(x.flowQuality)}${x.flowReady?'':' (thiếu Strength)'} · σ13/ATR14 ${fmt(x.atr>0?x.sigma/x.atr:0)} · hệ số giảm nhiễu ${fmt(x.noisePenalty)}.`:`Độ dày WLR: chờ đủ 14 nến trước đã đóng (${x?.pairs??0} nến).`;})():null,
    (()=>{const x=wlrColorMap.get(t);if(x?.model==='h1-box-score')return $('phase-width').checked?null:wlrH1StyleText(x);if(x?.tone)return `Màu WLR khóa mềm: ${{early:'NHỊP SỚM — NHẠT, NÉT MỎNG, CHƯA XÁC NHẬN',confirmed:'ĐỒNG THUẬN ĐẬM',weak:'CHƯA XÁC NHẬN — NHẠT',conflict:'XUNG ĐỘT — VÀNG CAM',neutral:'TRUNG TÍNH — XÁM'}[x.tone]} · dốc/σ EWMA ${fmt(x.smoothed)}${x.early?` · dốc giá 4/σ ${fmt(x.priceScore)} · cụm 2/3 thân nến cùng phía WLR`:``} · Composite ${fmt(x.referenceComposite)} · SPY V ${fmt(x.referenceVolume)}${x.pendingCount?' · đang chờ nến thứ hai xác nhận sắc độ':''}${x.closed?' · nến đã đóng':' · giữ màu nến đóng trước'}.`;return x?`Màu WLR ${x.direction>0?'XANH':x.direction<0?'ĐỎ':'VÀNG TRUNG TÍNH'} theo Composite ${Number.isFinite(x.referenceComposite)?x.referenceComposite.toFixed(3):'—'} × SPY V ${Number.isFinite(x.referenceVolume)?x.referenceVolume.toFixed(3):'—'} · vào ±0,15 / thoát ±0,07${x.closed?' · đã xác nhận khi đóng nến':' · giữ màu nến đóng trước, chưa dùng Strength nến đang chạy'}. Màu thể hiện dòng tiền, không phải dấu độ dốc giá.`:null;})(),
    displayedColorText,
    nfAbsorptionDetail(t),
    $('oi-candle-bars-toggle')?.checked&&$('symbol').value==='SPYUSDT'?(()=>{const x=oiBarState.points.get(t);return x?`ΔOI theo nến ${signed(x.delta)} · SPY V ${signed(x.spyV)} · C Taker NF ${signed(x.net)} · ${OI_GROUP_LABELS[x.kind]??'không đủ đồng thuận'}${x.pinAdjusted?' · pin bar phản đối chiều thân':''} · ${x.gateReady?`|ΔOI| ${fmt(Math.abs(x.delta))} / ngưỡng P${Math.round(x.percentile*100)} ${fmt(x.threshold)}: ${x.gatePassed?'VƯỢT NGƯỠNG':'CHƯA VƯỢT NGƯỠNG'}`:'CHỜ ĐỦ 10 ΔOI NỀN'}. Chiều cao cột = |ΔOI|; cột xanh khi giá tăng, đỏ khi giá giảm. Thân nến: OI tăng đậm không viền, OI giảm có viền kem; OI giảm là giảm tổng vị thế mở.`:'ΔOI theo nến: cần nến đóng và hai mẫu OI liên tiếp trong lịch sử đã tải.';})():null,
    `Điểm xác nhận ${state.score??'—'}/100 = Taker ${fmt(state.taker)}/50 + Dải ${fmt(state.pair)}/30 + |Strength| ${fmt(state.strength)}/20. Điểm theo quy tắc, không phải xác suất thắng.`];
  const nodes=text.filter(Boolean).map(value=>{const div=document.createElement('div');div.textContent=value;return div;});
  $('tooltip').replaceChildren(...nodes);
}
function updateNfAbsorptionMarkers(){
  const enabled=$('composite').checked&&$('symbol').value==='SPYUSDT'&&['15m','1h'].includes($('interval').value)&&Boolean($('nf-absorption-toggle')?.checked);
  const points=enabled?(rows.SPYUSDT??[]).flatMap(b=>{
    const a=nfAbsorptionMap.get(b.t);if(!a)return [];
    return [{time:b.t/1000,position:a.direction>0?'belowBar':'aboveBar',shape:'square',color:a.color,size:.85}];
  }):[];
  setMarkers(nfAbsorptionMarkers,points);
  $('chart').dataset.nfAbsorptionPriceMarkers=String(points.length);
  $('chart').dataset.nfAbsorptionPriceMarkerMode=enabled?'on':'off';
  $('chart').dataset.nfAbsorptionPriceMarkerShape='square';
  $('chart').dataset.nfAbsorptionPriceMarkerSides='buy-below;sell-above';
}
function toggle(){
  updateNfAbsorptionMarkers();
  updateNfSmoothReadout(inspectedTime);
  
  scheduleAbaBandColors();
  updateH1ScoreLineReadout(inspectedTime);
  setOptions(series.COMPOSITE,{visible:$('composite').checked});
  setOptions(series.NFABS,{visible:$('composite').checked&&['15m','1h'].includes($('interval').value)&&Boolean($('nf-absorption-toggle')?.checked)});
  for(const item of [series.spyCum,...spyCumRuns])setOptions(item,{visible:$('composite').checked});
  $('day-separators').style.display=$('markers').checked?'block':'none';scheduleDaySeparators();
  setOptions(series.priceMid,{visible:$('price-bands').checked});
  updatePivotZones();
  updateFixedPaneReadouts();
  setOptions(marks,{visible:$('markers').checked});
}
function showStartupPreview(data){
 const bars=data[$('symbol').value]??[];if(!bars.length)return;
 const previewCandles=bars.map(x=>({time:x.t/1000,open:x.o,high:x.h,low:x.l,close:x.c}));
 writeSeries('price',price,previewCandles,`startup|${data.interval}|candles`);
 const last=bars.at(-1).t,first=bars.find(x=>x.t>=last-FIT_WINDOW_MS)?.t??bars[0].t;
 chart.timeScale().setVisibleRange({from:first/1000,to:last/1000});
 $('chart').dataset.startupPhase='preview';
 $('live-indicator').textContent='◌ ĐANG TẢI LỊCH SỬ';
 requestAnimationFrame(()=>{$('chart').dataset.firstPricePaintMs??=String(Math.round(performance.now()));});
}
function sameCandles(current,previous){
 return current.length===previous.length&&current.every((bar,i)=>{
   const old=previous[i];
   return bar===old||(bar.t===old.t&&bar.end===old.end&&bar.o===old.o&&bar.h===old.h&&bar.l===old.l&&
     bar.c===old.c&&bar.v===old.v&&bar.q===old.q&&bar.buy===old.buy&&bar.day===old.day&&bar.session===old.session);
 });
}
function acceptChartData(source,fit,live,days=source.days){
 const step=STEPS[source.interval];
 const cutoff=Math.floor((source.serverTime-days*86400000)/step)*step;
 const data={...source,days,SPYUSDT:source.SPYUSDT.filter(row=>row.t>=cutoff),QQQUSDT:source.QQQUSDT.filter(row=>row.t>=cutoff)};
 if(source.historical&&(!data.SPYUSDT.length||!data.QQQUSDT.length))throw Error('Kho chưa có nến M15 trong cửa sổ đã chọn');
 chartSource=source;
 if(oiStamp!==data.interval)void refreshOiWidths(data.interval);
 // Reuse analysis when a live poll only advances the server clock.
 const unchanged=chartLiveResponse&&live&&cache?.interval===data.interval&&cache.days===data.days&&
   sameCandles(data.SPYUSDT,cache.SPYUSDT)&&sameCandles(data.QQQUSDT,cache.QQQUSDT);
 if(!unchanged){
  rows={SPYUSDT:analyze(data.SPYUSDT,step),QQQUSDT:analyze(data.QQQUSDT,step),COMPOSITE:analyze(composite(data.SPYUSDT,data.QQQUSDT,step),step)};
  volumeStrengthRows=analyze(data.SPYUSDT,step,{strength:calculateVolumeStrength(data.SPYUSDT,step)});
  spyVolumeDeltaRows=directionalVolumeDelta(rows.SPYUSDT,step);
  volumeStrengthMap=new Map(volumeStrengthRows.map(r=>[r.t,r]));
  maps=Object.fromEntries(Object.entries(rows).map(([k,v])=>[k,new Map(v.map(x=>[x.t,x]))]));
 }
 cache=data;
 if(oiWidthClock!==Math.floor(data.serverTime/step)){oiWidths=oiWidthByBar(oiAppliedSamples,step,data.serverTime);oiWidthClock=Math.floor(data.serverTime/step);}
 chartLiveResponse=Boolean(live&&!data.historical&&!data.partial);serverOffsetMs=data.serverTime-Date.now();lastSuccess=chartLiveResponse?new Date():null;restoreH1Colors(data);render(fit);setLive();updateH1TrendAgeReadout();
 void refreshOiWidths(data.interval,data.serverTime);
 $('chart').dataset.startupPhase='ready';$('chart').setAttribute('aria-busy','false');
}
async function refresh(clear=false){
  controller?.abort();controller=new AbortController();const gen=++generation;
  loading=true;$('refresh').disabled=true;
  void refreshOiWidths($('interval').value);
 if(clear){resetStudies();cache=null;renkoInputs=null;chartLiveResponse=false;rows={};volumeStrengthRows=[];spyVolumeDeltaRows=[];volumeStrengthMap=new Map();maps={};lastSuccess=null;inspectedTime=null;pivotZoneKey='';pivotZoneState={ready:false,reason:'history',support:null,resistance:null};render(true);}
  const interval=$('interval').value,days=Number($('days').value);
  if(!cache){$('chart').dataset.startupPhase='loading';$('chart').setAttribute('aria-busy','true');}
  status(`Đang xác minh SPYUSDT/QQQUSDT và tải ${interval} · ${days} ngày…`);
  try{
    const data=await load(interval,days,{signal:controller.signal,previous:chartSource,warmupStart:(now,days,step)=>Math.min(renkoHistoryStart(now,days,step),[900000,3600000].includes(step)?Math.floor(now/step)*step-(days+12)*86400000:Infinity),previewSymbol:$('symbol').value,onPreview:data=>{if(gen===generation&&!cache)showStartupPreview(data);}});if(gen!==generation)return;
    acceptChartData(data,clear,true);
    const modelText=interval==='15m'?' · Nghiên cứu lịch sử chạy nền':'';
    status(`SPYUSDT + QQQUSDT · TRADING / ${data.contracts.map(x=>x.contractType).join(' + ')} · ${rows.SPYUSDT.length}/${rows.QQQUSDT.length} nến, gồm nến đang chạy · ${rows.COMPOSITE.length} timestamp chung${modelText} · ${data.incremental?'cập nhật realtime ~3 giây':'tải lịch sử song song'} · cập nhật ${lastSuccess.toLocaleTimeString('vi-VN')} · ${rows.COMPOSITE.length?'Dữ liệu thật Binance':'Composite chưa có dữ liệu giao nhau'}`);
  }catch(e){
    if(gen!==generation)return;
    chartLiveResponse=false;
    if(!cache){render(true);$('chart').dataset.startupPhase='error';$('chart').setAttribute('aria-busy','false');}
    if(!cache&&interval==='15m'){
     try{const historical=await chartHistoryFallback({interval,days:30,signal:controller.signal});if(gen!==generation)return;acceptChartData(historical,true,false,days);}
     catch(historyError){if(gen!==generation)return;$('chart').dataset.historyFallbackError=historyError.message;}
    }
    setLive();updateCrossSpyVReadout();status(`${e.message}. Có thể bị CORS, vùng truy cập, mất mạng hoặc rate limit. ${cache?(cache.historical?'Đang hiển thị lịch sử đã lưu, không phải dữ liệu live.':`Dữ liệu cũ chưa cập nhật${lastSuccess?` (lần thành công ${lastSuccess.toLocaleTimeString('vi-VN')})`:''}.`):'Không có dữ liệu thay thế; biểu đồ để trống.'} Dùng Tải lại sau khi kiểm tra kết nối.`,true);
  }finally{if(gen===generation){loading=false;$('refresh').disabled=false;}}
}
function exportCSV(){
  const source=$('signal').value,data=rows[source]??[];
  const keys=['t','session','v','q','buy','sell','net','nf','raw','adjusted','mid','upper','lower','confidence'];
  const csv=[keys.join(','),...data.map(x=>keys.map(k=>x[k]??'').join(','))].join('\n');
  const url=URL.createObjectURL(new Blob([csv],{type:'text/csv;charset=utf-8'})),a=document.createElement('a');a.href=url;a.download=`${source}-${$('interval').value}-quote-netflow.csv`;a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
}
function fitChart(windowMs=FIT_WINDOW_MS){
  for(let pane=0;pane<chart.panes().length;pane++)chart.priceScale('right',pane).applyOptions({autoScale:true});series.COMPOSITE.priceScale().applyOptions({autoScale:true});
  const data=rows[$('symbol').value]??[],host=$('chart');
  if(data.length){
    const lastIndex=data.length-1,lastTime=data[lastIndex].t,cutoff=lastTime-windowMs,firstIndex=Math.max(0,data.findIndex(bar=>bar.t>=cutoff));
    const rightPadding=Math.max(0,Math.min(6,Math.max(2,Math.round((lastIndex-firstIndex+1)*.04))));
    chart.timeScale().setVisibleLogicalRange({from:firstIndex-.5,to:lastIndex+rightPadding});host.dataset.fitWindowHours=String(windowMs/3600000);host.dataset.fitStart=String(data[firstIndex].t);host.dataset.fitEnd=String(lastTime);
  }else{chart.timeScale().fitContent();delete host.dataset.fitWindowHours;delete host.dataset.fitStart;delete host.dataset.fitEnd;}
  scheduleDaySeparators();
}
function isFullChart(){const card=document.querySelector('.chart-card');return document.fullscreenElement===card||card.classList.contains('fullscreen-fallback');}
function syncFullChart(){const active=isFullChart();$('fullscreen').textContent=active?'✕ Thu nhỏ':'⛶ Full chart';$('fullscreen').setAttribute('aria-pressed',String(active));const markerButton=$('day-rth-fullscreen');if(markerButton){markerButton.hidden=!active;markerButton.textContent=`Ngày / RTH: ${$('markers').checked?'BẬT':'TẮT'}`;markerButton.setAttribute('aria-pressed',String($('markers').checked));}document.body.classList.toggle('chart-fullscreen',active);if(active&&$('chart-settings'))$('chart-settings').open=false;applyResponsiveChartOptions();setTimeout(()=>{window.dispatchEvent(new Event('resize'));scheduleDaySeparators();},50);}
async function toggleFullChart(){
  const card=document.querySelector('.chart-card');
  if(document.fullscreenElement===card){await document.exitFullscreen();return;}
  if(card.classList.contains('fullscreen-fallback')){card.classList.remove('fullscreen-fallback');syncFullChart();return;}
  // A user gesture can request native fullscreen; automatic entry uses viewport layout.
  try{if(!card.requestFullscreen)throw Error('Fullscreen API unavailable');await card.requestFullscreen({navigationUI:'hide'});}catch{card.classList.add('fullscreen-fallback');syncFullChart();}
}
function bindChartGestures(){
  const host=$('chart'),activeTouches=new Set();let start=null,lastTap=null,multiTouch=false,lastTouchToggle=-Infinity;
  const canToggle=()=>isFullChart()||$('double-tap-full').checked;
  const toggle=()=>{if(canToggle())void toggleFullChart();};
  host.addEventListener('dblclick',event=>{if(performance.now()-lastTouchToggle<700||!canToggle())return;event.preventDefault();toggle();},{capture:true});
  host.addEventListener('pointerdown',event=>{if(event.pointerType!=='touch')return;activeTouches.add(event.pointerId);if(activeTouches.size>1){multiTouch=true;start=null;lastTap=null;return;}start={id:event.pointerId,x:event.clientX,y:event.clientY,moved:false};},{capture:true});
  host.addEventListener('pointermove',event=>{if(event.pointerType!=='touch'||!start||start.id!==event.pointerId)return;if(Math.hypot(event.clientX-start.x,event.clientY-start.y)>TAP_MOVE_TOLERANCE)start.moved=true;},{capture:true});
  const finish=event=>{
    if(event.pointerType!=='touch')return;activeTouches.delete(event.pointerId);
    if(multiTouch){if(!activeTouches.size){multiTouch=false;start=null;lastTap=null;}return;}
    if(!start||start.id!==event.pointerId||start.moved){start=null;lastTap=null;return;}
    const tap={time:performance.now(),x:event.clientX,y:event.clientY};start=null;
    if(lastTap&&tap.time-lastTap.time<=DOUBLE_TAP_MS&&Math.hypot(tap.x-lastTap.x,tap.y-lastTap.y)<=DOUBLE_TAP_DISTANCE){lastTap=null;event.preventDefault();lastTouchToggle=tap.time;toggle();}else lastTap=tap;
  };
  host.addEventListener('pointerup',finish,{capture:true});host.addEventListener('pointercancel',event=>{if(event.pointerType==='touch'){activeTouches.delete(event.pointerId);start=null;lastTap=null;if(!activeTouches.size)multiTouch=false;}},{capture:true});
}
if(init()){
  setupChartActions();
  const actions=document.querySelector('.chart-actions');
  actions.prepend($('fullscreen'),$('chart-history'),$('live-indicator'),$('spyusdt-session-change'),$('chart-frame-switch'));
  $('chart-save').after($('h1-color-strip-mode'),$('wlr-projection-mode'));

  const chartCard=document.querySelector('.chart-card');
  const chartNotes=document.createElement('details');chartNotes.id='chart-notes';const notesSummary=document.createElement('summary');notesSummary.textContent='Giải thích và trạng thái chỉ báo';chartNotes.append(notesSummary);chartCard.after(chartNotes);
  for(const node of chartCard.querySelectorAll('#tooltip,.hint'))chartNotes.append(node);
  const oiBarLabel=document.createElement('label'),oiBarToggle=document.createElement('input'),oiBarStatus=document.createElement('span');
  oiBarToggle.id='oi-candle-bars-toggle';oiBarToggle.type='checkbox';oiBarToggle.checked=true;oiBarStatus.id='oi-candle-bars-status';oiBarStatus.textContent='ΔOI theo nến · WAIT';
  oiBarLabel.title='Cột sát đáy pane SPY V, cao theo |ΔOI|: thân nến, SPY V và C Taker NF phải cùng hướng; chia thành 4 nhóm tăng/giảm × OI tăng/giảm. Cột xanh khi giá tăng, đỏ khi giá giảm, độc lập dấu ΔOI; màu thân nến trên chart vẫn phân biệt bốn nhóm. Phải vượt ngưỡng ΔOI đã chọn. C Taker NF dùng dấu, chưa đặt ngưỡng độ mạnh. Nến đóng, OI liên tiếp, lịch sử lưu tối đa 90 ngày trên trình duyệt; thiếu OI để trống.';oiBarLabel.append(oiBarToggle,oiBarStatus);$('alignment').closest('label').after(oiBarLabel);
  const pinLabel=document.createElement('label'),pinToggle=document.createElement('input');pinToggle.id='oi-candle-pin-toggle';pinToggle.type='checkbox';pinToggle.checked=true;pinLabel.title='Thân ≤35% biên độ, râu chính ≥60% và ít nhất gấp đôi râu còn lại: hướng từ chối giá theo râu. Pin ngược thân bị loại vì không đồng dấu SPY V thực tế; không đổi histogram hay màu nến.';pinLabel.append(pinToggle,'Lọc pin bar ΔOI');oiBarLabel.after(pinLabel);
  oiBarToggle.onchange=pinToggle.onchange=()=>render(false);
  const gateLabel=document.createElement('label'),gateSelect=document.createElement('select');gateSelect.id='oi-delta-percentile';gateSelect.setAttribute('aria-label','Ngưỡng ΔOI');
  for(const [value,text] of [['0.60','P60 · 10 nến'],['0.62','P62 · 10 nến'],['0.70','P70 · 10 nến'],['0.80','P80 · 10 nến']]){const option=document.createElement('option');option.value=value;option.textContent=text;gateSelect.append(option);}
  gateSelect.value='0.62';
  gateLabel.title='Chỉ đánh dấu thân nến và vẽ cột khi |ΔOI| lớn hơn phân vị đã chọn của |ΔOI| ở đúng 10 nến đóng liền trước. Mặc định P62, nội suy tuyến tính. Không tính nến hiện tại vào nền; thiếu dữ liệu hoặc đứt chuỗi thì chờ đủ nền. Áp dụng cả lịch sử; phổ ΔOI theo giá vẫn tính như cũ.';gateLabel.append('Ngưỡng ΔOI > ',gateSelect);pinLabel.after(gateLabel);gateSelect.onchange=()=>render(false);
  const boldLabel=document.createElement('label'),boldToggle=document.createElement('input');boldToggle.id='oi-bold-candles-toggle';boldToggle.type='checkbox';boldToggle.checked=true;boldLabel.title='Nến đồng thuận OI: thân rộng tối đa 90% bước nến. Nến tăng trở lại xanh cũ: #1243be khi OI tăng, #1351ee khi OI giảm. Nến giảm tím đậm rực: #9333ea khi OI tăng, #a855f7 khi OI giảm. OI tăng không viền; OI giảm: nến up viền xanh ngọc sáng, nến down viền vàng cam. Viền dày tối đa 2 px, nằm trong thân nến. Chỉ áp dụng nến đóng vượt ngưỡng ΔOI.';boldLabel.append(boldToggle,'Nến đồng thuận OI đậm');gateLabel.after(boldLabel);boldToggle.onchange=()=>render(false);
  const spyBodyLabel=document.createElement('label'),spyBodyToggle=document.createElement('input');
  spyBodyToggle.id='spy-volume-body-toggle';spyBodyToggle.type='checkbox';spyBodyToggle.checked=true;
  spyBodyLabel.title='Nét liền trong pane SPY V trên SPY M15, vàng khi trên 0 và trắng khi dưới 0. Thay volume bằng |Close − Open|, giữ dấu theo hướng thân nến và nguồn H1 đang dùng cho màu nến, ĐẢO V₂.';
  spyBodyLabel.append(spyBodyToggle,'SPY V thân nến · EWMA cố định');$('alignment').closest('label').after(spyBodyLabel);
  spyBodyToggle.onchange=()=>render(false);
  const daoV2Label=document.createElement('label'),daoV2Toggle=document.createElement('input');
  daoV2Toggle.id='dao-v2-toggle';daoV2Toggle.type='checkbox';daoV2Toggle.checked=true;
  daoV2Label.title='ĐẢO V₂ · 1 nến: giải giá đổi dấu SPY V ở nến kế tiếp của khung M15/H1. ATR thích ứng = 60% ATR8 + 40% ATR14; P85 dịch chuyển giá đóng cửa theo hướng đảo, chuẩn hóa bằng ATR tại nến trước. Trọng số P85 64/256 mẫu = 55/45, hệ số chặn 0,55–3; thiếu 32 mẫu dùng 1,5. Không có nghiệm trong biên thì ngắt nét. Nến LIVE là mốc xem trước, không xác nhận đảo chiều.';
  daoV2Label.append(daoV2Toggle,'ĐẢO V₂');spyBodyLabel.after(daoV2Label);
  daoV2Toggle.onchange=()=>render(false);
  const nfLabel=document.createElement('label'),nfInput=document.createElement('input'),nfWindow=document.createElement('select');
  nfInput.id='nf-smooth-toggle';nfInput.type='checkbox';nfInput.checked=true;nfWindow.id='nf-smooth-window';
  for(const n of [4,8]){const option=document.createElement('option');option.value=String(n);option.textContent=n+' M15';nfWindow.append(option);}
  nfLabel.append(nfInput,'C Taker NF · SPY mượt ',nfWindow);nfLabel.title='Line trong pane SPY trên SPY M15: NF SPY thật, chuẩn hóa SMA20, cộng 4/8 nến, EWMA tự thích ứng, nền 500. Chỉ nến đóng; thiếu SPY thì ngắt. Histogram NF tích lũy theo cụm màu SPY V thân nến để đối chiếu.';spyBodyLabel.after(nfLabel);
  nfInput.onchange=()=>render(false);nfWindow.onchange=()=>render(false);
   for(const id of ['alignment','oi-candle-bars-toggle','spy-volume-body-toggle','nf-smooth-toggle','h1-score-line-toggle','composite-nf-mirror','composite-nf-mode']){const node=$(id);const label=node?.closest('label')??node?.closest('button');if(label)label.style.display='none';}
  tpoLayer=mountTpo({chart,price,controls:document.querySelector('.toggles'),host:$('chart'),get:getJSON,context:()=>({symbol:$('symbol').value,interval:$('interval').value,bars:rows[$('symbol').value]??[],now:cache?.serverTime??Date.now()})});
  gexLayer=mountGex({chart,price,chartSetup:readChartSetup(),context:()=>({...gexFlowState,...hedgeM15Context(),live:isChartLive(),symbol:$('symbol').value,anchor:exposureAnchorTime,bars:rows[$('symbol').value]??[],step:STEPS[$('interval').value],now:Date.now()+serverOffsetMs})});
  SETUP_CONTROL_IDS.push(...TPO_CONTROL_IDS);
  restoreSavedSetup();syncChartFrameButtons();syncColorStripButton();
  wlrBandShapeControl.restore(readChartSetup());
  // Restore the C histogram once for setups saved before the taker plot cleanup.
  // Subsequent user choices remain under the normal Save setup control.
  try{
    const key='netflow:restore-composite-histogram:v1';
    if(!localStorage.getItem(key)){
      $('composite').checked=true;
      const saved=JSON.parse(localStorage.getItem(SETUP_STORAGE_KEY)||'null');
      if(saved?.version===1&&saved.controls){
        saved.controls.composite=true;
        localStorage.setItem(SETUP_STORAGE_KEY,JSON.stringify(saved));
      }
      localStorage.setItem(key,'done');
    }
  }catch{$('composite').checked=true;}
  syncDisplayModeButtons();
  $('refresh').onclick=()=>refresh();$('interval').onchange=()=>{syncChartFrameButtons();syncDisplayModeButtons();updateH1TrendAgeReadout();refresh(true);};$('days').onchange=()=>refresh(true);
  for(const id of ['symbol','signal'])$(id).onchange=()=>{syncDisplayModeButtons();resetStudies();render(false);setLive();updateH1TrendAgeReadout();};
  for(const id of ['composite','alignment','price-bands','pivot-zones'])$(id).onchange=toggle;
  $('markers').addEventListener('change',()=>{const enabled=$('markers').checked;$('day-separators').style.display=enabled?'block':'none';setOptions(marks,{visible:enabled});const fullButton=$('day-rth-fullscreen');if(fullButton){fullButton.textContent=`Ngày / RTH: ${enabled?'BẬT':'TẮT'}`;fullButton.setAttribute('aria-pressed',String(enabled));}scheduleDaySeparators();});$('day-rth-fullscreen').onclick=()=>{$('markers').checked=!$('markers').checked;$('markers').dispatchEvent(new Event('change',{bubbles:true}));};
  $('composite-nf-mirror').onchange=()=>render(false);
  $('wlr-soft-color-mode').onclick=()=>{const input=$('wlr-soft-colors');input.checked=!input.checked;syncDisplayModeButtons();render(false);};
  $('wlr-band-color-mode').onclick=()=>{$('wlr-band-colors').checked=!$('wlr-band-colors').checked;syncDisplayModeButtons();updateAbaBandColors();};
  $('wlr-band-spy-v-color-mode').onclick=()=>{$('wlr-band-spy-v-colors').checked=!$('wlr-band-spy-v-colors').checked;syncDisplayModeButtons();updateAbaBandColors();};
  $('wlr-band-inverse-correlation-color-mode').onclick=()=>{$('wlr-band-inverse-correlation-colors').checked=!$('wlr-band-inverse-correlation-colors').checked;syncDisplayModeButtons();updateAbaBandColors();};
  $('wlr-band-inverse-correlation-threshold').onchange=()=>{syncDisplayModeButtons();updateAbaBandColors();};
  $('wlr-width-mode').onclick=()=>{$('phase-width').checked=!$('phase-width').checked;syncDisplayModeButtons();render(false);};
  $('h1-box-candle-mode').onclick=()=>{$('candle-h1-box-color').checked=!$('candle-h1-box-color').checked;syncDisplayModeButtons();render(false);};
  $('fit').onclick=()=>fitChart();$('chart-fit').onclick=()=>fitChart();$('chart-fit-half').onclick=()=>fitChart(FIT_HALF_WINDOW_MS);$('chart-save').onclick=saveChartSetup;$('fullscreen').onclick=toggleFullChart;
  document.addEventListener('fullscreenchange',syncFullChart);document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.querySelector('.chart-card').classList.contains('fullscreen-fallback')){document.querySelector('.chart-card').classList.remove('fullscreen-fallback');syncFullChart();}});
  // Automatic viewport mode does not require browser fullscreen permission.
  chartCard.classList.add('fullscreen-fallback');syncFullChart();
  restoreSavedPaneLayout();
  $('export').onclick=exportCSV;
  syncCompositePaneModeButton();
  $('composite-nf-mode').onclick=()=>{
    compositePaneMode=compositePaneMode==='taker'?'body':'taker';
    try{globalThis.localStorage?.setItem(COMPOSITE_PANE_MODE_KEY,compositePaneMode);}catch{}
    render(false);
  };
  const changeCalendarFilter=()=>{delete $('calendar-list').dataset.positioned;renderCalendar();};$('calendar-impact').onchange=changeCalendarFilter;$('calendar-currency').onchange=changeCalendarFilter;$('calendar-refresh').onclick=refreshCalendar;
  ensureStudiesWorker();studiesWorker.postMessage({type:'prefetch'});
  void refreshOiWidths($('interval').value);
  void currentOiLoader.start();
  setInterval(()=>{if(!document.hidden&&$('symbol').value==='SPYUSDT'){void currentOiLoader.start();}},1000);
  setLive();refreshCalendar();refresh(true);setInterval(()=>{if(!isChartLive()){setLive();updateCrossSpyVReadout();}updateH1TrendAgeReadout();void refreshHedgeM15();if(!document.hidden&&!loading)refresh();else if(!document.hidden)gexLayer?.refreshHedge?.();},LIVE_REFRESH_MS);
  setInterval(()=>{if(!document.hidden)void refreshOiWidths($('interval').value);},15000);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden){void refreshOiWidths($('interval').value);void currentOiLoader.start();}});
  setInterval(()=>{if(!document.hidden)refreshCalendar();},CALENDAR_REFRESH_MS);
  setInterval(updateCandleCountdown,250);
}





