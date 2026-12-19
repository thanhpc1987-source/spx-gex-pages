import {SpectrumPrimitive} from './spectrum-primitive.mjs?v=20261104-oi-smooth1';
import {stopBreakEvent,stopZoneId,latestStopBreaks} from './sl-breaks.mjs?v=20261129-sl-break1';
export function mountStopBreaks({chart,price,host,workerFactory=()=>new Worker(new URL('./sl-break-worker.mjs?v=20261129-sl-break1',import.meta.url),{type:'module'})}){
  let contextKey='',state=null,visible=false,history=[],observed=[],armed={},worker=null,busy=false,pending=null,requested='',completed='',generation=0;
  const primitive=new SpectrumPrimitive(({context:ctx,mediaSize:{width,height}})=>{
    if(!visible)return;
    ctx.beginPath();ctx.rect(0,0,width,height);ctx.clip();ctx.lineCap='round';
    for(const event of latestStopBreaks([...history,...observed],state?.now)){
      const x=chart.timeScale().timeToCoordinate(event.time/1000),y=price.priceToCoordinate(event.level);
      if(![x,y].every(Number.isFinite)||x<0||x>width||y<0||y>height)continue;
      const d=event.direction,color=d>0?'#48d9ff':'#ff5477',tail=y+d*18;
      ctx.beginPath();ctx.moveTo(x,tail);ctx.lineTo(x,y);ctx.strokeStyle='#06101d';ctx.lineWidth=5;ctx.stroke();
      ctx.strokeStyle=color;ctx.lineWidth=2;ctx.stroke();
      ctx.beginPath();ctx.moveTo(x,y);ctx.lineTo(x-5,y+d*8);ctx.lineTo(x+5,y+d*8);ctx.closePath();
      ctx.fillStyle=event.provisional?'#0e1726':color;ctx.fill();ctx.stroke();
      ctx.font='bold 10px sans-serif';ctx.textAlign=x>width-65?'right':'left';
      ctx.lineWidth=3;ctx.strokeStyle='#06101d';const labelX=x+(x>width-65?-8:8),labelY=tail+3;
      ctx.strokeText(event.label,labelX,labelY);ctx.fillStyle=color;ctx.fillText(event.label,labelX,labelY);
    }
  });
  price.attachPrimitive(primitive);
  function redraw(){
    const events=latestStopBreaks([...history,...observed],state?.now);
    host.dataset.slBrokenMarkers=String(visible?events.length:0);
    host.dataset.slBrokenEvents=JSON.stringify(visible?events:[]);primitive.redraw();
  }
  function send(){
    if(busy||!pending)return;
    const request=pending;pending=null;busy=true;requested=request.key;
    if(!worker){
      worker=workerFactory();worker.onmessage=({data})=>{
        busy=false;
        if(data.id===generation&&data.key===requested){
          completed=data.key;
          if(data.result){history=data.result.events;host.dataset.slBreakReplay='ready';}
          else host.dataset.slBreakReplay='error';
          redraw();
        }
        send();
      };
      worker.onerror=()=>{busy=false;host.dataset.slBreakReplay='error';};
    }
    worker.postMessage(request);
  }
  return {update(context){
    state=context;visible=context.enabled&&context.interval==='15m';
    const key=context.symbol+'|'+context.interval;
    if(key!==contextKey){contextKey=key;generation++;history=[];observed=[];armed={};requested='';completed='';pending=null;}
    if(!visible){redraw();return;}
    const latest=context.price.at(-1);
    if(latest){
      for(const kind of ['support','resistance']){
        const old=armed[kind];
        // For a level first observed during a live candle, use subsequent quotes
        // only; an earlier wick in that candle must not create a retroactive hit.
        const event=old?stopBreakEvent(old,latest,{closeOnly:old.knownAt>latest.t,provisional:latest.t+900000>context.now}):null;
        if(event){globalThis.dispatchEvent(new CustomEvent('dvp:sl-break',{detail:{...event,observed:true}}));observed=latestStopBreaks([...observed,{...event,observed:true}],context.now);delete armed[kind];}
        const zone=context.selected[kind],inside=zone&&(kind==='support'?latest.c>=zone.level:latest.c<=zone.level);
        if(inside){const id=stopZoneId({...zone,kind});if(!observed.some(e=>e.zoneId===id))armed[kind]={...zone,kind,knownAt:old&&stopZoneId(old)===id&&old.level===zone.level?old.knownAt:context.now};}
      }
    }
    const closed=context.price.findLast(b=>b.t+900000<=context.now),last=closed?.t??0;
    const signature=context.records.map(r=>[r.blockStart,r.score,r.status].join(':')).join(',');
    const replayKey=[key,context.price[0]?.t,last,signature,context.oiSamples.length].join('|');
    if(context.symbol==='SPYUSDT'&&context.interval==='15m'&&replayKey!==completed&&replayKey!==requested){
      pending={id:generation,key:replayKey,context:{...context,price:context.price.filter(b=>b.t<=last)}};
      host.dataset.slBreakReplay='loading';send();
    }
    redraw();
  }};
}
