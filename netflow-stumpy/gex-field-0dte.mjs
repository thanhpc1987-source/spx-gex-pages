export function gammaField(points, spot, atr) {
  const rows=points.filter(p=>Number.isFinite(p.price)&&Number.isFinite(p.delta)).sort((a,b)=>a.price-b.price);
  if(rows.length<2||!(spot>0)||!(atr>0))return null;
  const gaps=rows.slice(1).map((p,i)=>p.price-rows[i].price).filter(v=>v>0).sort((a,b)=>a-b);
  if(!gaps.length)return null;
  const width=Math.max(gaps[Math.floor((gaps.length-1)/2)]*.7,atr*.8);
  const radius=6*width;
  const nearby=rows.filter(p=>Math.abs(p.price-spot)<=radius+3*width);
  const positive=nearby.filter(p=>p.delta>0);
  const negative=nearby.filter(p=>p.delta<0);
  const curve=[];
  let peak=0,negativePeak=0;
  for(let i=-96;i<=96;i++){
    const price=spot+i*width/16;
    let depth=0;
    for(const p of positive){
      const distance=(price-p.price)/width;
      if(Math.abs(distance)<4)depth+=p.delta*Math.exp(-.5*distance*distance);
    }
    let negativeDepth=0;
    for(const p of negative){
      const distance=(price-p.price)/width;
      if(Math.abs(distance)<4)negativeDepth-=p.delta*Math.exp(-.5*distance*distance);
    }
    negativePeak=Math.max(negativePeak,negativeDepth);
    curve.push({price,depth,negativeDepth});
    peak=Math.max(peak,depth);
  }
  const wells=[];
  for(let i=1;i<curve.length-1;i++){
    const p=curve[i];
    if(p.depth<peak*.05||p.depth<=curve[i-1].depth||p.depth<curve[i+1].depth)continue;
    wells.push({...p,index:i,score:p.depth/(1+((p.price-spot)/width)**2)});
  }
  const below=wells.filter(p=>p.price<=spot).at(-1);
  const above=wells.find(p=>p.price>spot);
  let boundary=null;
  if(below&&above){
    const between=curve.slice(below.index,above.index+1);
    const low=Math.min(...between.map(p=>p.depth));
    boundary=(between.find(p=>p.depth===low).price+between.findLast(p=>p.depth===low).price)/2;
  }
  const candidates=[below,above].filter(Boolean).sort((a,b)=>b.score-a.score);
  return {curve,peak,candidates,boundary,negativePeak,width};
}

export function drawField(ctx,field,x,half,header,height,toY,font,showCurve,showZones){
  const left=x-half+2, span=half-2;
  ctx.save();
  ctx.beginPath();ctx.rect(x-half,header,half*2,height-header);ctx.clip();
  const scale=Math.max(field.peak,field.negativePeak);
  if(showCurve&&scale>0){
    ctx.lineWidth=1.7;
    ctx.setLineDash([5,3]);
    for(const [key,direction,color] of [['depth',-1,'#36e3b1'],['negativeDepth',1,'#ff7955']]){
      ctx.strokeStyle=color;
      ctx.beginPath();
      let active=false;
      for(const p of field.curve){
        const y=toY(p.price)??NaN;
        const magnitude=p[key]/scale;
        if(!Number.isFinite(y)||magnitude<.005){active=false;continue;}
        const px=x+direction*span*magnitude;
        if(active)ctx.lineTo(px,y);
        else ctx.moveTo(px,y);
        active=true;
      }
      ctx.stroke();
    }
    ctx.setLineDash([]);
  }
  if(!showZones){ctx.restore();return;}
  if(field.boundary!==null){
    const y=toY(field.boundary);
    if(Number.isFinite(y)){
      ctx.strokeStyle='#ebbc65';ctx.setLineDash([3,3]);ctx.beginPath();
      ctx.moveTo(left,y);ctx.lineTo(x+half,y);ctx.stroke();ctx.setLineDash([]);
    }
  }
  let lastY=-Infinity;
  for(const [i,p] of field.candidates.entries()){
    const y=toY(p.price)??NaN;
    if(!Number.isFinite(y)||y<header||y>height)continue;
    const color=i?'#9bb8d3':'#55edcd';
    ctx.fillStyle=i?'#90caff14':'#55edcd26';
    const band=Math.abs(toY(p.price+.2*field.width)-y);
    const h=Math.min(10,Math.max(2,band||2));
    // Compare the two wells within this symbol, keeping a visible minimum.
    const strength=p.score/field.candidates[0].score;
    const length=(half*2-4)*(.12+.88*strength);
    ctx.fillRect(left,y-h,length,2*h);
    ctx.fillStyle=color;ctx.fillRect(left,y-1,length,i?1:2);
    ctx.fillRect(left+length-2,y-h,2,2*h);
    if(Math.abs(y-lastY)<font+5||half<40)continue;
    const ty=y<header+font+6?y+font+3:y-4;
    if(ty>height)continue;
    ctx.font='600 '+font+'px sans-serif';ctx.textAlign='right';
    ctx.fillStyle='#091526';ctx.fillRect(x+half-5*font,ty-font,5*font,font+3);
    ctx.fillStyle=color;ctx.fillText(p.price.toFixed(2),x+half-2,ty,5*font-3);
    lastY=y;
  }
  ctx.restore();
}

