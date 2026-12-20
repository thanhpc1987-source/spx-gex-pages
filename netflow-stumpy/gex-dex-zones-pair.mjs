const finite=n=>typeof n==='number'&&Number.isFinite(n);

function median(values){
  const rows=values.filter(v=>finite(v)&&v>0).sort((a,b)=>a-b);
  return rows.length?rows[Math.floor(rows.length/2)]:null;
}

export function gexDexZones({gex,dex,spot,bars=[],step,now=Date.now(),maxPerSide=3}={}){
  if(!gex?.mapping||!Array.isArray(gex.rows)||!finite(spot)||spot<=0)return [];
  const map=gex.mapping,rows=gex.rows.filter(r=>finite(r.strike)&&finite(r.net));
  if(!rows.length)return [];
  const targetPrice=strike=>strike*map.ratio+map.offset;
  const visible=rows.filter(r=>Math.abs(targetPrice(r.strike)/spot-1)<=.045);
  if(!visible.length)return [];
  const gexMagnitude=r=>Math.max(Math.abs(r.net),Math.abs(r.call??0)+Math.abs(r.put??0));
  const gexPeak=Math.max(...visible.map(gexMagnitude),0);
  if(!(gexPeak>0))return [];
  const dexRows=new Map((Array.isArray(dex?.rows)?dex.rows:[]).filter(r=>finite(r.strike)&&finite(r.net)).map(r=>[r.strike,r]));
  const dexPeak=Math.max(0,...[...dexRows.values()].filter(r=>Math.abs(targetPrice(r.strike)/spot-1)<=.045).map(r=>Math.abs(r.net)));
  const prices=visible.map(r=>targetPrice(r.strike)).sort((a,b)=>a-b),gaps=[];
  for(let i=1;i<prices.length;i++)if(prices[i]>prices[i-1])gaps.push(prices[i]-prices[i-1]);
  const strikeGap=median(gaps)??spot*.001;
  const history=(bars??[]).filter(b=>[b.t,b.h,b.l,b.c].every(finite)).sort((a,b)=>a.t-b.t);
  const ranges=history.slice(-15).map((b,i,a)=>i?Math.max(b.h-b.l,Math.abs(b.h-a[i-1].c),Math.abs(b.l-a[i-1].c)):b.h-b.l);
  const atr=ranges.length>=5?ranges.reduce((s,v)=>s+v,0)/ranges.length:spot*.004;
  const spacing=Math.max(strikeGap*1.5,atr*.22,spot*.001);
  const halfWidth=Math.max(strikeGap*.65,atr*.12,spot*.00035);
  const referenceSpot=finite(map.target)?map.target:spot;
  const candidates=visible.map(r=>{
    const center=targetPrice(r.strike),gm=gexMagnitude(r)/gexPeak,delta=dexRows.get(r.strike),dm=dexPeak&&delta?Math.abs(delta.net)/dexPeak:0;
    return {key:String(r.strike),strike:r.strike,center,low:center-halfWidth,high:center+halfWidth,gex:gm,dex:dm,score:dexPeak>0?.72*gm+.28*dm:gm,kind:center<referenceSpot?'support':'resistance'};
  }).filter(r=>Math.abs(r.center/spot-1)<=.04&&r.gex>=.18)
    .sort((a,b)=>b.score-a.score);
  const selected=[];
  for(const candidate of candidates){
    if(selected.some(r=>Math.abs(r.center-candidate.center)<spacing))continue;
    if(selected.filter(r=>r.kind===candidate.kind).length>=maxPerSide)continue;
    selected.push(candidate);
    if(selected.filter(r=>r.kind==='support').length>=maxPerSide&&selected.filter(r=>r.kind==='resistance').length>=maxPerSide)break;
  }
  const closed=history.filter(b=>!finite(step)||b.t+step<=now);
  const lastClosed=closed.at(-1),forming=history.at(-1);
  const buffer=Math.max(atr*.04,strikeGap*.15,spot*.00015);
  return selected.map(zone=>{
    let lastBreak=null,previous=null;
    for(const bar of closed){
      if(previous&&(!finite(step)||bar.t-previous.t===step)){
        if(previous.c<=zone.high+buffer&&bar.c>zone.high+buffer)lastBreak={time:bar.t,direction:1};
        else if(previous.c>=zone.low-buffer&&bar.c<zone.low-buffer)lastBreak={time:bar.t,direction:-1};
      }
      previous=bar;
    }
    const remainsBeyond=lastBreak&&(lastBreak.direction>0?lastClosed?.c>zone.high+buffer:lastClosed?.c<zone.low-buffer);
    const retesting=lastClosed?.c>=zone.low-buffer&&lastClosed?.c<=zone.high+buffer;
    const formingLive=forming&&finite(step)&&forming.t+step>now;
    const liveTouches=Boolean(formingLive&&forming.h>=zone.low-buffer&&forming.l<=zone.high+buffer);
    const broken=Boolean(remainsBeyond&&!liveTouches);
    return {...zone,status:liveTouches?'watch':broken?'broken':retesting?'watch':'active',
      breakDirection:lastBreak?.direction??0,breakTime:lastBreak?.time??null,buffer};
  }).sort((a,b)=>a.center-b.center);
}

export function drawGexDexZones({context:ctx,mediaSize:{width,height},zones=[],priceToY,layout}){
  if(!zones.length||width<80||height<=0||typeof priceToY!=='function'||!finite(layout?.x)||!(layout.half>0))return;
  const left=Math.max(0,layout.x-layout.half),right=Math.min(width-1,layout.x+layout.half);
  const profileWidth=right-left;
  if(profileWidth<=8)return;
  ctx.save();ctx.beginPath();ctx.rect(0,0,width,height);ctx.clip();ctx.textBaseline='middle';ctx.font='600 10px sans-serif';
  for(const zone of zones){
    const y1=priceToY(zone.high),y2=priceToY(zone.low);
    if(!finite(y1)||!finite(y2))continue;
    const top=Math.max(0,Math.min(y1,y2)),bottom=Math.min(height,Math.max(y1,y2));if(bottom<0||top>height)continue;
    const strength=Math.max(0,Math.min(1,zone.score));
    const length=profileWidth*(.4+.4*strength),x=right-length,h=Math.max(5,bottom-top);
    const base=zone.status==='broken'?(zone.breakDirection>0?'#36e6ad':'#ff5263'):zone.status==='watch'?'#ffd166':zone.source==='SPY 5DTE'?(zone.kind==='support'?'#7dd3fc':'#f0abfc'):(zone.kind==='support'?'#38d9c0':'#ff917c');
    ctx.globalAlpha=zone.status==='broken'?.30:zone.status==='watch'?.24:.11+.12*strength;
    ctx.fillStyle=base;ctx.fillRect(x,top,length,h);
    ctx.globalAlpha=zone.status==='broken'?.92:zone.status==='watch'?.78:.30+.35*strength;
    ctx.lineWidth=zone.status==='broken'?1.6:1;ctx.strokeStyle=base;
    ctx.setLineDash(zone.status==='watch'?[4,3]:[]);ctx.strokeRect(x,top,length,h);ctx.setLineDash([]);
    const arrow=zone.breakDirection>0?'↑':zone.breakDirection<0?'↓':'';
    const zoneName=zone.kind==='support'?'HT':'KC';
    const title=zone.status==='broken'?zoneName+' ĐÃ PHÁ '+arrow:zone.status==='watch'?zoneName+' · ĐANG KIỂM TRA':zoneName;
    const source=zone.source??'';
    const fullLabel=`${source} ${title} · ${Math.round(strength*100)}%`.trim();
    const compactLabel=`${source.split(' ')[0]} ${zoneName}${zone.status==='broken'?arrow:zone.status==='watch'?'?':''}`.trim();
    const maxLabelWidth=length-6;
    const label=ctx.measureText(fullLabel).width<=maxLabelWidth?fullLabel:compactLabel;
    ctx.globalAlpha=.96;ctx.fillStyle=base;ctx.textAlign='right';
    ctx.fillText(label,right-3,Math.max(7,Math.min(height-7,(top+bottom)/2)),maxLabelWidth);
  }
  ctx.restore();
}
