import {spyBodyDivergences} from './spy-body-divergence.mjs?v=20261129-body-div1';
import {SpectrumPrimitive} from './spectrum-primitive.mjs?v=20261104-oi-smooth1';

export function mountSpyBodyDivergence({chart,L,price,writeSeries,controls,actions,host,requestRender}){
  const input=document.createElement('input'),label=document.createElement('label'),button=document.createElement('button');
  input.id='spy-body-divergence-toggle';input.type='checkbox';input.checked=true;
  label.append(input,'Phân kỳ giá / SPY V thân nến');
  label.title='SPY M15: nối hai đỉnh giá cao hơn khi SPY V thân nến tại cùng hai nến thấp hơn (đỏ), hoặc hai đáy giá thấp hơn khi SPY V cao hơn (xanh). Pivot 3 trái / 2 phải, chỉ nến đóng; giá lệch ≥0,15 ATR và SPY V lệch ≥0,08. Hai mốc cách 4–64 nến. Nối đồng thời trên giá và pane SPY V, tối đa 6 cặp gần nhất. Chỉ xuất hiện sau nến xác nhận, không phải tín hiệu vào lệnh.';
  controls.append(label);button.id='spy-body-divergence-mode';button.type='button';button.title=label.title;button.setAttribute('aria-controls',input.id);actions.append(button);
  // Own a native pane series: primitives attached to the hidden body line are
  // suppressed by the chart. This series paints only divergence, never a line.
  const bodySeries=chart.addSeries(L.LineSeries,{
    priceScaleId:'right',lineVisible:false,pointMarkersVisible:false,
    priceLineVisible:false,lastValueVisible:false,crosshairMarkerVisible:false,
    title:'',visible:false,autoscaleInfoProvider:original=>{
      const info=original();if(!info)return null;
      const amplitude=Math.max(.01,Math.abs(info.priceRange.minValue),Math.abs(info.priceRange.maxValue));
      return {...info,priceRange:{minValue:-amplitude,maxValue:amplitude}};
    }
  },1);
  let events=[],enabled=false,supported=false;
  const primitive=(series,field)=>new SpectrumPrimitive(({context:ctx,mediaSize:{width,height}})=>{
    if(!enabled)return;
    ctx.beginPath();ctx.rect(0,0,width,height);ctx.clip();ctx.lineCap='round';ctx.lineJoin='round';
    for(const event of events){
      const a=event.first,b=event.second,x1=chart.timeScale().timeToCoordinate(a.t/1000),x2=chart.timeScale().timeToCoordinate(b.t/1000),y1=series.priceToCoordinate(a[field]),y2=series.priceToCoordinate(b[field]);
      if(![x1,x2,y1,y2].every(Number.isFinite))continue;
      if(Math.max(x1,x2)<0||Math.min(x1,x2)>width)continue;
      const color=event.direction==='bullish'?'#24e3b1':'#ff5477';
      ctx.setLineDash([]);ctx.beginPath();ctx.moveTo(x1,y1);ctx.lineTo(x2,y2);ctx.strokeStyle='#07111f';ctx.lineWidth=5;ctx.stroke();
      ctx.strokeStyle=color;ctx.lineWidth=2;ctx.stroke();
      for(const [x,y] of [[x1,y1],[x2,y2]]){ctx.beginPath();ctx.arc(x,y,3,0,Math.PI*2);ctx.fillStyle=color;ctx.fill();}
    }
  });
  const priceLayer=primitive(price,'price'),bodyLayer=primitive(bodySeries,'strength');
  price.attachPrimitive(priceLayer);bodySeries.attachPrimitive(bodyLayer);
  function sync(){
    button.textContent='Phân kỳ SPY V: '+(input.checked?'BẬT':'TẮT');button.setAttribute('aria-pressed',String(input.checked));
    button.title=label.title+(!supported?' Hiện chỉ hỗ trợ SPY M15.':` Đang vẽ ${events.length} cặp; độc lập nút hiện SPY V thân nến.`);
  }
  input.onchange=()=>{sync();requestRender();};button.onclick=()=>{input.checked=!input.checked;input.onchange();};sync();
  return {input,button,update({bars=[],bodyRows=[],now,symbol,interval}){
    supported=symbol==='SPYUSDT'&&interval==='15m';enabled=input.checked&&supported;
    bodySeries.applyOptions({visible:enabled});
    writeSeries('spyBodyDivergenceAnchor',bodySeries,enabled?bodyRows.map(r=>Number.isFinite(r.adjusted)?{time:r.t/1000,value:r.adjusted}:{time:r.t/1000}):[],`${symbol}|${interval}|${enabled}`);
    events=enabled?spyBodyDivergences(bars,bodyRows,{now}).events.slice(-6):[];
    host.dataset.spyBodyDivergences=String(events.length);host.dataset.spyBodyDivergenceSource='SPY_BODY_FIXED_EWMA';
    sync();priceLayer.redraw();bodyLayer.redraw();
  }};
}
