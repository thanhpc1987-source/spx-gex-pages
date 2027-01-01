import {test} from 'node:test';
import assert from 'node:assert/strict';
import {angleBandSegments,mountWlrAngleBands,projectAngleBands,projectPriceBands,WLR_ANGLE_MODE,WLR_RENKO_DAYS,normalizeRenkoBrickAtr} from '../wlr-band-angle.mjs';
import {mountWlrBandShape} from '../wlr-band-shape-ui.mjs';

const step=900000,t0=Date.UTC(2026,11,18,14,30);
const make=values=>values.map((mid,i)=>({t:t0+i*step,upper:mid+.6+i*.01,lower:mid-.6-i*.01}));
const turn=()=>make(Array.from({length:40},(_,i)=>100+Math.min(i,8)*.25-Math.max(0,i-18)*.20));
const candlesFor=rows=>rows.map(row=>{
  const center=(row.upper+row.lower)/2;
  return {t:row.t,o:center,c:center,h:row.upper+.25,l:row.lower-.35};
});
const model=(rows,now=rows.at(-1).t+step,options={})=>angleBandSegments(rows,{
  step,now,candles:candlesFor(rows),atrByTime:new Map(rows.map(row=>[row.t,1])),...options
});
const start=g=>g.points[0].t,end=g=>g.points.at(-1).t;
const locks=groups=>groups.flatMap(g=>g.segments.filter(s=>s.confirmedAt!==null)
  .map(s=>({t:g.points[s.end].t,dir:s.direction,confirmedAt:s.confirmedAt})));

test('Renko display covers the last 14 days without creating overlong groups',()=>{
  assert.equal(WLR_RENKO_DAYS,14);
  const rows=make(Array.from({length:16*96},(_,i)=>100+i*.12));
  const before=structuredClone(rows);
  const groups=model(rows);
  assert.equal(start(groups[0]),rows[2*96].t);
  assert.equal(end(groups.at(-1)),rows.at(-1).t);
  assert.ok(groups.length>=8);
  assert.deepEqual(rows,before);
  for(const [i,g] of groups.entries()){
    assert.ok(g.segments.length<=3);
    assert.ok(g.points.length<=25);
    if(i>0)assert.equal(start(g),end(groups[i-1]));
    if(i<groups.length-1)assert.ok(g.segments.every(s=>s.confirmedAt!==null));
  }
  assert.equal(groups.at(-1).segments.at(-1).confirmedAt,null);
});

test('Renko emits rising, flat and falling directions without changing prices',()=>{
  const rows=turn(),original=structuredClone(rows),groups=model(rows);
  assert.deepEqual(groups[0].segments.map(s=>s.direction),[1,0,-1]);
  assert.deepEqual(rows,original);
  assert.equal(groups.at(-1).segments.at(-1).confirmedAt,null);
});

test('a retracement under two bricks does not reverse a Renko direction',()=>{
  const rising=Array.from({length:12},(_,i)=>100+i*.5);
  const small=model(make([...rising,105.25,104.75,104.82,105.07,105.25]));
  assert.ok(!small.some(g=>g.segments.some(s=>s.direction===-1)));
  const big=model(make([...rising,105.25,104.75,104.25,104,103.9,103.75]));
  assert.ok(big.some(g=>g.segments.some(s=>s.direction===-1)));
});

test('no live candle or later response is needed to lock existing pivots',()=>{
  const rows=turn(),closed=rows.slice(0,24),prior=model(closed);
  const live={...rows[24],upper:150,lower:148};
  assert.deepEqual(locks(prior),locks(model([...closed,live],live.t+step-1)));
  assert.ok(locks(prior).every(s=>s.confirmedAt>=s.t+2*step));
});

test('both sides of a data gap still appear and do not connect through it',()=>{
  const flat=make(Array.from({length:45},(_,i)=>100+(i%2)*.01));
  const gap=flat.map((r,i)=>({...r,t:r.t+(i>=22?3*step:0)}));
  const groups=model(gap);
  assert.equal(start(groups[0]),gap[0].t);
  assert.equal(end(groups[0]),gap[21].t);
  assert.equal(start(groups[1]),gap[22].t);
  assert.ok(groups.flatMap(g=>g.segments).every(s=>s.direction===0));
});

test('independent horizontal and vertical zoom and pan lock both rails to 45 screen degrees',()=>{
  const rows=turn(),groups=model(rows),candles=new Map(candlesFor(rows).map(c=>[c.t,c]));
  const close=(actual,expected)=>assert.ok(Math.abs(actual-expected)<1e-8);
  for(const xScale of [.5,3,6,11,40,100])for(const yScale of [1,9,12,25,200])for(const xOffset of [-500,0,800]){
    const yOffset=300;
    for(const g of groups){
      const timeToX=time=>((time-t0/1000)/(step/1000))*xScale+xOffset;
      const priceToY=price=>yOffset-(price-100)*yScale;
      const plot=projectAngleBands(g,timeToX,priceToY);
      assert.equal(plot.length,g.geometry.segments.length);
      let bestUpper=Infinity,bestLower=Infinity;
      for(const [i,s] of plot.entries()){
        close(s.x1,timeToX(g.points[s.start].t/1000));
        close(s.x2,timeToX(g.points[s.end].t/1000));
        for(const field of ['upper','lower']){
          close(Math.atan2(s[field].y1-s[field].y2,s.x2-s.x1)*180/Math.PI,s.direction*45);
          if(i>0)close(plot[i-1][field].y2,s[field].y1);
        }
        if(i>0)close(plot[i-1].x2,s.x1);
        for(let j=s.start;j<=s.end&&j<g.closed;j++){
          const f=(timeToX(g.points[j].t/1000)-s.x1)/(s.x2-s.x1),c=candles.get(g.points[j].t);
          const u=s.upper.y1+f*(s.upper.y2-s.upper.y1),l=s.lower.y1+f*(s.lower.y2-s.lower.y1);
          const du=priceToY(c.h)-u,dl=l-priceToY(c.l);
          assert.ok(du>=-1e-8&&dl>=-1e-8);
          bestUpper=Math.min(bestUpper,Math.abs(du));bestLower=Math.min(bestLower,Math.abs(dl));
        }
      }
      close(bestUpper,0);close(bestLower,0);
    }
  }
});

test('pure panning translates rails with prices and times without altering their relative shape',()=>{
  for(const g of model(turn())){
    const X=t=>(t-t0/1000)/900*6,Y=p=>600-p*4;
    const a=projectAngleBands(g,X,Y),b=projectAngleBands(g,t=>X(t)+113,p=>Y(p)-27);
    for(const [i,s] of a.entries()){
      assert.ok(Math.abs(b[i].x1-s.x1-113)<1e-8);
      for(const field of ['upper','lower'])for(const y of ['y1','y2'])
        assert.ok(Math.abs(b[i][field][y]-s[field][y]+27)<1e-8);
    }
  }
});

test('changes to the open candle do not move the price-space geometry',()=>{
  const rows=turn(),live=rows.at(-1),now=live.t+step-1;
  const changed=[...rows.slice(0,-1),{...live,upper:150,lower:146}];
  const atrByTime=new Map(rows.map(row=>[row.t,1]));
  const widenedAtr=new Map(atrByTime).set(live.t,100);
  assert.deepEqual(model(rows,now,{atrByTime}).map(g=>g.geometry),
    model(changed,now,{atrByTime:widenedAtr}).map(g=>g.geometry));
});

test('flat groups use independent candle wick highs and lows even when ATR changes',()=>{
  const rows=make(Array.from({length:49},()=>100));
  const prices=rows.map(({t},i)=>({t,h:i<24?102:111,l:i<24?95:98}));
  prices[8].h=105;
  prices[18].l=94;
  prices[31].h=113;
  const baseline=model(rows,undefined,{candles:prices,brickAtr:.25}).map(group=>group.geometry);
  const updated=model(rows,undefined,{candles:prices,brickAtr:2}).map(group=>group.geometry);
  assert.deepEqual(updated,baseline);
  assert.deepEqual(baseline.map(group=>group.segments.map(s=>[s.resistanceFrom,s.supportFrom])),[
    [[111,94]],[[113,98]]
  ]);
  const highWick=prices.map((candle,i)=>i===8?{...candle,h:120}:candle);
  const widened=model(rows,undefined,{candles:highWick}).map(group=>group.geometry);
  assert.equal(widened[0].segments[0].resistanceFrom,120);
  assert.equal(widened[0].segments[0].supportFrom,94);
  assert.deepEqual(widened[1],baseline[1]);
});

test('sloping rails envelope every closed candle and touch at least one wick each',()=>{
  const rows=turn(),candles=candlesFor(rows);
  for(const group of model(rows,undefined,{candles})){
    let bestResistance=Infinity,bestSupport=Infinity;
    for(const segment of group.geometry.segments){
      for(let i=segment.start;i<=segment.end&&i<group.closed;i++){
        const candle=candles[(group.points[i].t-t0)/step];
        const fraction=(i-segment.start)/(segment.end-segment.start);
        const upper=segment.resistanceFrom+(segment.resistanceTo-segment.resistanceFrom)*fraction;
        const lower=segment.supportFrom+(segment.supportTo-segment.supportFrom)*fraction;
        assert.ok(upper>=candle.h-1e-10);
        assert.ok(lower<=candle.l+1e-10);
        bestResistance=Math.min(bestResistance,Math.abs(upper-candle.h));
        bestSupport=Math.min(bestSupport,Math.abs(lower-candle.l));
      }
    }
    assert.ok(bestResistance<1e-10&&bestSupport<1e-10);
  }
});

test('missing candle data does not create a support or resistance rail',()=>{
  const rows=turn(),candles=candlesFor(rows).filter((_,i)=>i!==3);
  assert.equal(model(rows,undefined,{candles})[0].geometry,null);
});

test('the SPY automatic profile draws longer groups while manual uses the original rules',()=>{
  const rows=make(Array.from({length:160},(_,i)=>100+i*.4));
  const standard=model(rows,undefined,{brickMode:'auto'});
  const spy=model(rows,undefined,{brickMode:'auto',stableSpy:true});
  assert.ok(spy.some(group=>group.points.length===49));
  assert.ok(spy.every(group=>group.points.length<=49&&group.segments.length<=3));
  assert.ok(standard.every(group=>group.points.length<=25));
  assert.deepEqual(model(rows,undefined,{brickAtr:.75,stableSpy:true}),model(rows,undefined,{brickAtr:.75}));
});

test('SPY wick percentiles keep an isolated wick from widening a mature group',()=>{
  const rows=make(Array.from({length:49},()=>100));
  const candles=rows.map(({t})=>({t,o:100,c:100,h:102,l:98}));
  candles[9].h=150;
  const options={candles,brickMode:'auto'};
  const standard=model(rows,undefined,options);
  const [stable]=model(rows,undefined,{...options,stableSpy:true});
  assert.equal(standard[0].geometry.segments[0].resistanceFrom,150);
  assert.equal(stable.geometry.segments[0].resistanceFrom,102);
  assert.equal(stable.geometry.segments[0].supportFrom,98);
});

test('SPY clips the first group to 14 days without refitting it after the cutoff advances',()=>{
  const rows=make(Array.from({length:16*96},(_,i)=>100+i*.4));
  const now=rows.at(-9).t,options={stableSpy:true,brickMode:'auto'};
  const [before]=model(rows,now,options),[after]=model(rows,now+step,options);
  assert.ok(before.visibleStart>0);
  assert.ok(before.geometry);
  assert.equal(after.visibleStart,before.visibleStart+1);
  assert.equal(before.points[0].t,after.points[0].t);
  assert.deepEqual(after.geometry,before.geometry);
  const timeToX=time=>(time-t0/1000)/(step/1000)*8;
  const [projected]=projectAngleBands(after,timeToX,price=>price);
  const expectedStart=now+step-WLR_RENKO_DAYS*24*60*60*1000;
  assert.equal(projected.x1,timeToX(expectedStart/1000));
  const [full]=projectAngleBands({...after,visibleStart:0},timeToX,price=>price);
  const fraction=(projected.x1-full.x1)/(full.x2-full.x1);
  assert.ok(Math.abs(projected.upper.y1-(full.upper.y1+fraction*(full.upper.y2-full.upper.y1)))<1e-8);
  const [warmup]=projectAngleBands(after,time=>time<expectedStart/1000?null:timeToX(time),price=>price);
  assert.deepEqual(warmup,projected);
});

test('SPY automatic brick size smooths an ATR jump on a newly accepted closed brick',()=>{
  const rows=make(Array.from({length:48},(_,i)=>100+i*3));
  const atrByTime=new Map(rows.map(row=>[row.t,1])).set(rows.at(-1).t,8);
  const settings={atrByTime,brickMode:'auto'};
  const standard=model(rows,undefined,settings);
  const stable=model(rows,undefined,{...settings,stableSpy:true});
  assert.equal(standard.at(-1).brickAtr,.35);
  const expected=(.35+.35*8)/2/8;
  assert.ok(Math.abs(stable.at(-1).brickAtr-expected)<1e-8);
});

test('manual brick sizes are bounded, rounded, and affect reversal sensitivity',()=>{
  assert.equal(normalizeRenkoBrickAtr(''),.50);
  assert.equal(normalizeRenkoBrickAtr('invalid'),.50);
  assert.equal(normalizeRenkoBrickAtr(.01),.10);
  assert.equal(normalizeRenkoBrickAtr(.37),.35);
  assert.equal(normalizeRenkoBrickAtr(17),3);
  const rows=make([...Array.from({length:12},(_,i)=>100+i*.5),105.25,104.75,104.82,105.07,105.25]);
  const sensitive=model(rows,undefined,{brickAtr:.25});
  const steady=model(rows,undefined,{brickAtr:.75});
  assert.ok(sensitive.flatMap(g=>g.segments).some(s=>s.direction===-1));
  assert.ok(!steady.flatMap(g=>g.segments).some(s=>s.direction===-1));
  assert.equal(sensitive.at(-1).brickAtr,.25);
  assert.equal(steady.at(-1).brickAtr,.75);
});

test('auto makes bricks smaller in a trend and larger when the path is noisy',()=>{
  const trend=make(Array.from({length:48},(_,i)=>100+i*.85));
  const noise=make(Array.from({length:48},(_,i)=>100+(i%2)*3));
  assert.equal(model(trend,undefined,{brickMode:'auto'}).at(-1).brickAtr,.35);
  assert.equal(model(noise,undefined,{brickMode:'auto'}).at(-1).brickAtr,.85);
  const altered=make([...Array.from({length:48},(_,i)=>100+i*.85),20]);
  assert.equal(model(altered,altered.at(-1).t+step-1,{brickMode:'auto'}).at(-1).brickAtr,.35);
});

test('the Renko settings restore together and controls only show in the appropriate modes',()=>{
  const values=new Map(),added=[];
  const makeNode=tag=>({tag,value:'',style:{},setAttribute(){},append(...children){this.children=[...(this.children??[]),...children];}});
  const storage={getItem:k=>values.get(k),setItem:(k,v)=>values.set(k,v)};
  const document={createElement:makeNode,getElementById:()=>({closest:()=>({after:(...nodes)=>added.push(...nodes)})})};
  const first=mountWlrBandShape({document,storage,onChange(){}});
  assert.ok(added.slice(1).every(node=>node.hidden));
  first.select.value=WLR_ANGLE_MODE;
  first.select.onchange();
  const reference=added[1].children[0],brickMode=added[2].children[1],input=added[3].children[1];
  assert.equal(added[3].hidden,false);
  input.value='0.75';
  input.onchange();
  brickMode.value='auto';
  brickMode.onchange();
  assert.equal(added[3].hidden,true);
  assert.equal(added[4].hidden,false);
  first.updateBrickReadout(.85);
  assert.match(added[4].textContent,/0,85/);
  reference.checked=false;
  reference.onchange();
  const second=mountWlrBandShape({document,storage,onChange(){}});
  second.restore(null);
  assert.equal(second.select.value,WLR_ANGLE_MODE);
  assert.deepEqual(second.brickSettings(),{brickMode:'auto',brickAtr:.75});
  assert.equal(added[7].children[0].checked,false);
  assert.equal(added[10].hidden,false);
});

for (const brickMode of ['auto','manual']) {
  test(`solid Renko rails stay fixed at a constant viewport on every M15 close (${brickMode})`,()=>{
    const rows=make(Array.from({length:170},(_,i)=>{
      const j=i%60;
      return 600+.5*Math.max(0,Math.min(j-13,41-j));
    }));
    const candles=candlesFor(rows).map((bar,i)=>({
      ...bar,h:bar.h+(i%60>=19?1.5:0),l:bar.l-(i%60>=21 ? .8 : 0)
    }));
    const locked=new Map();
    for(let n=8;n<rows.length;n++){
      const now=rows[n].t;
      const groups=model(rows.slice(0,n+1),now,{candles,stableSpy:true,brickMode});
      const current=new Map();
      for(const group of groups){
        for(const s of projectAngleBands(group,t=>t,p=>p)){
          if(s.confirmedAt===null)continue;
          assert.ok(s.confirmedAt<=now);
          current.set(s.x1,s);
        }
      }
      for(const [x,s] of locked)assert.deepEqual(current.get(x),s,`repaint at candle ${n}, start ${x}`);
      for(const [x,s] of current)locked.set(x,s);
    }
    assert.ok([...locked.values()].some(s=>s.direction===0 && s.upper.y1===s.upper.y2 && s.lower.y1===s.lower.y2));
    assert.ok([...locked.values()].some(s=>s.direction!==0));
  });

  test(`a pending turn at the Renko group limit cannot retract a solid line (${brickMode})`,()=>{
    const cap=brickMode==='auto'?48:24,confirm=brickMode==='auto'?3:2;
    const rows=make(Array.from({length:cap+10},(_,i)=>600+Math.max(0,i-cap+1)));
    const view=n=>model(rows.slice(0,n+1),rows[n].t,{stableSpy:true,brickMode})[0].segments;
    assert.equal(view(cap+1)[0].confirmedAt,null);
    const turned=view(cap+confirm);
    assert.equal(turned[0].end,cap-1);
    assert.ok(turned.every(s=>s.confirmedAt!==null));
    assert.deepEqual(view(cap+8),turned);
  });
}

test('price lock holds actual rail prices across zoom and pan',()=>{
  const groups=model(turn());
  for(const g of groups)for(const scale of [1,3,15,100]){
    const X=t=>(t-t0/1000)/900*7+123, Y=p=>500-p*scale;
    const projected=projectPriceBands(g,X,Y);
    for(const s of projected){
      const orig=g.geometry.segments.find(x=>x.end===s.end);
      assert.ok(Math.abs((500-s.upper.y2)/scale-orig.resistanceTo)<1e-8);
      assert.ok(Math.abs((500-s.lower.y2)/scale-orig.supportTo)<1e-8);
    }
  }
});

test('actual renderer switches projection, paints both rails at ±45°/0°, and survives independent scale changes',()=>{
  const groups=model(turn()), host={dataset:{}}, drawn=[];
  let primitive, xScale=6,yScale=35,xOffset=30,yOffset=300,start;
  const context={save(){},restore(){},beginPath(){},rect(){},clip(){},setLineDash(){},
    moveTo(x,y){start={x,y};},lineTo(x,y){drawn.push({start,end:{x,y}});},stroke(){}};
  const price={attachPrimitive(p){primitive=p;p.attached({requestUpdate(){}});},priceToCoordinate(p){return yOffset-(p-100)*yScale;}};
  const chart={timeScale:()=>({timeToCoordinate:t=>(t-t0/1000)/(step/1000)*xScale+xOffset})};
  const renderer=mountWlrAngleBands({chart,price,host});
  const paint=()=>{drawn.length=0;primitive.paneViews()[0].renderer().draw({useMediaCoordinateSpace(fn){fn({context,mediaSize:{width:1600,height:900}});}});};
  const slopes=()=>drawn.map(({start,end})=>Math.atan2(start.y-end.y,end.x-start.x)*180/Math.PI);
  const verify=()=>{paint();assert.ok(drawn.length>=6);assert.ok(slopes().some(a=>Math.abs(a-45)<1e-8));assert.ok(slopes().some(a=>Math.abs(a+45)<1e-8));assert.ok(slopes().every(a=>[-45,0,45].some(b=>Math.abs(a-b)<1e-8)));assert.equal(host.dataset.wlrAngleRenderMode,'screen-45');assert.equal(Number(host.dataset.wlrAngleMaxError),0);};
  renderer.update(groups,()=> '#fff');verify();
  for(const [x,y,dx,dy] of [[2,90,120,240],[19,12,0,450],[8,32,-20,500]]){
    xScale=x;yScale=y;xOffset=dx;yOffset=dy;verify();
  }
  renderer.update(groups,()=> '#fff',true);paint();
  assert.equal(host.dataset.wlrAngleRenderMode,'fixed-price');
  assert.ok(slopes().some(a=>![-45,0,45].some(b=>Math.abs(a-b)<1e-4)));
  renderer.update(groups,()=> '#fff',false);verify();
});
test('old price-lock preference migrates to 45 degrees, new explicit lock persists',()=>{
  const values=new Map([['netflow:wlr-band-shape:v1',JSON.stringify({mode:WLR_ANGLE_MODE,lockPrice:true,savedAt:1})]]),added=[];
  const document={createElement:tag=>({tag,value:'',style:{},setAttribute(){},append(...children){this.children=[...(this.children??[]),...children];}}),getElementById:()=>({closest:()=>({after:(...nodes)=>added.push(...nodes)})})};
  const storage={getItem:k=>values.get(k),setItem:(k,v)=>values.set(k,v)};
  const first=mountWlrBandShape({document,storage,onChange(){}});first.restore(null);
  assert.equal(first.select.value,WLR_ANGLE_MODE);
  assert.equal(added[5].children[0].checked,false);
  first.toggleProjection();assert.equal(added[5].children[0].checked,true);
  const second=mountWlrBandShape({document,storage,onChange(){}});second.restore(null);
  assert.equal(added[11].children[0].checked,true);
  second.toggleProjection();assert.equal(added[11].children[0].checked,false);
});
