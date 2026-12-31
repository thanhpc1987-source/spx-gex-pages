import test from 'node:test';
import assert from 'node:assert/strict';
import {priorSession,darkPlan,parseDark,cleanDark,momentumLayout,buildMomentumSnapshot,momentumScore,momentumSeries,mergeMomentum,referenceMomentum} from './profile-momentum-core.mjs';
import {drawDarkProfile,mountMomentum} from './profile-momentum-ui.mjs';
const now=Date.parse('2026-12-30T15:01:00Z'),day='2026-12-30',source='2026-12-29';
const dpBody={data:{columns:['price','low','high','notional_usd'],rows:[[735,734,736,30],[740,739,741,100]]},meta:{symbol:'SPY',from:'2026-12-22',to:source}};
const d=parseDark(dpBody,source,now-60000);
const pair={spx0dte:{snapshotAt:new Date(now-60000).toISOString(),rows:[{strike:7340,net:10},{strike:7400,net:100},{strike:7380,net:-100}]},spy0dte:{snapshotAt:new Date(now-60000).toISOString(),rows:[{strike:735,net:10},{strike:740,net:90},{strike:738,net:-500}]}};
const maps={SPX:{ratio:.1,offset:0,target:737},SPY:{ratio:1,offset:0,target:737}};
test('Dark Pool uses previous completed trading session, excludes holidays, parses and rejects incomplete levels',()=>{
  assert.equal(priorSession(day),source);assert.equal(priorSession('2026-12-28'),'2026-12-24');
  assert.deepEqual(darkPlan(now),{day,source,auto:true});
  assert.equal(darkPlan(Date.parse('2026-12-30T12:59:00Z')).auto,false);
  assert.equal(d.bins.length,2);assert.equal(d.bins[1].volume,100);
  assert.throws(()=>parseDark(dpBody,'2026-12-28',now));
  assert.throws(()=>parseDark({...dpBody,next_cursor:'next'},source,now));
  assert.equal(cleanDark({...d,bins:[...d.bins,{price:739,low:738,high:740,volume:3}]}),null);
});
test('three columns fit desktop and mobile, preserve room for price and never overlap',()=>{
  for(const width of [180,260,375,599,600,900,1200,2000])for(const anchor of [-100,0,width/2,width+200,null]){
    const l=momentumLayout(width,anchor,true);
    assert.ok(l.left.x-l.left.half>=Math.floor(width*.28));
    assert.ok(l.right.x-l.right.half>l.left.x+l.left.half);
    assert.ok(l.dark.left>l.right.x+l.right.half&&l.dark.left+l.dark.width<=width-7.99);
    assert.equal(momentumLayout(width,anchor,false).dark,null);
  }
});
test('DP + normalized SPX + SPY pressure, signs and timestamps are causal',()=>{
  const s=buildMomentumSnapshot(pair,maps,d,now);
  assert.ok(s);assert.equal(s.spx[1].p,740);assert.equal(s.dpDate,source);
  const r=momentumScore(s,737,now);
  assert.ok(r.score>20&&r.score<=100);assert.ok(r.spx>0&&r.spy>0&&r.dp>0);assert.ok(r.negative>0);
  assert.ok(momentumScore(s,742,now).score<0);
  assert.equal(momentumScore(s,737,now+31*60000),null);
  assert.equal(buildMomentumSnapshot(pair,maps,{...d,date:'2026-12-28'},now),null);
  assert.equal(buildMomentumSnapshot({...pair,spy0dte:{...pair.spy0dte,snapshotAt:'2026-12-29T21:00:00Z'}},maps,d,now),null);
  assert.equal(buildMomentumSnapshot(pair,maps,d,Date.parse(day+'T13:00:00Z')),null);
  const neg=buildMomentumSnapshot({...pair,spx0dte:{...pair.spx0dte,rows:[{strike:7400,net:-100}]}},maps,d,now);
  assert.equal(momentumScore(neg,737,now).spx,0);assert.ok(momentumScore(neg,737,now).weak.includes('SPX'));
  assert.equal(mergeMomentum([s,{...s,observedAt:now+1000}],null).length,1);
  const bars=[{t:now-16*60000,c:737},{t:now-60000,c:737},{t:now+14*60000,c:742}];
  const out=momentumSeries([s],bars,15*60000,now+15*60000);
  assert.equal(out.score.find(v=>v.time===bars[0].t/1000)?.value,undefined);
  assert.equal(out.score.find(v=>v.time===bars[1].t/1000)?.value,r.score);assert.ok(out.score.find(v=>v.time===bars[2].t/1000).value<0);
});
test('reference works outside RTH and on stale or stored profiles without allowing historical capture',()=>{
  const late=now+8*3600000;
  const next=now+24*3600000;
  const staleDP={...d,date:'2026-12-28'};
  for(const t of [now+31*60000,late,next]){
    const ref=referenceMomentum(pair,maps,d,737,t);
    assert.ok(ref.result.score>20);assert.notEqual(ref.reason,'live');
    assert.equal(buildMomentumSnapshot(pair,maps,d,t),null);
  }
  const ref=referenceMomentum(pair,maps,staleDP,737,now);
  assert.ok(ref.result.score>20);assert.equal(ref.reason,'dp-date');
  assert.equal(buildMomentumSnapshot(pair,maps,staleDP,now),null);
  assert.deepEqual(referenceMomentum(pair,maps,null,737,now).missing,['DP']);
  assert.equal(referenceMomentum({...pair,spy0dte:{...pair.spy0dte,snapshotAt:'2026-12-29T21:00:00Z'}},maps,d,737,now).reason,'mixed');
  assert.equal(referenceMomentum(pair,maps,d,NaN,now).result,null);
  assert.equal(referenceMomentum(pair,maps,d,737,now-120000).reason,'time');
});
test('dark pool profile draws true vertical price bins and shades previous-session source',()=>{
  const labels=[],fills=[],ctx={fillStyle:'',save(){},restore(){},beginPath(){},rect(){},clip(){},fillText(text,x,y,w){labels.push(text)},fillRect(x,y,w,h){fills.push({x,y,w,h,color:this.fillStyle})}};
  const scope={context:ctx,mediaSize:{height:400,width:900}};
  drawDarkProfile(scope,{left:700,width:100},d,p=>220-(p-737)*30,now);
  assert.ok(labels.includes('Dark Pool 5P'));assert.ok(labels.includes('12-29'));
  const bars=fills.filter(v=>v.color==='rgba(170,139,240,.78)');
  assert.equal(bars.length,2);assert.ok(bars[1].w>bars[0].w);assert.ok(bars.every(x=>x.x>=700&&x.x+x.w<=800));
});

test('pane mounts, saves actual observations, shows score and removes without disturbing previous panes',async()=>{
  class El{
    constructor(){this.children=[];this.style={};this.events={};this.textContent='';this.checked=false;}
    querySelector(){return this.query??=new El();}
    append(v){this.children.push(v);}
    after(v){this.afterNode=v;}
    setAttribute(){}
    addEventListener(k,v){this.events[k]=v;}
  }
  const prior={document:globalThis.document,localStorage:globalThis.localStorage,LightweightCharts:globalThis.LightweightCharts,requestAnimationFrame:globalThis.requestAnimationFrame},realNow=Date.now;
  const makePane=()=>({factor:1,series:[],getStretchFactor(){return this.factor},setStretchFactor(n){this.factor=n},getSeries(){return this.series}});
  let panes=[makePane(),makePane(),makePane()],db=[];
  const chart={panes:()=>panes,addSeries(type,o,i){if(!panes[i])panes[i]=makePane();const item={data:[],setData(v){this.data=v},priceScale(){return {applyOptions(){}}},createPriceLine(){}};panes[i].series.push(item);return item;},removeSeries(s){for(const p of panes)p.series=p.series.filter(v=>v!==s)},removePane(i){panes.splice(i,1)}};
  const state={symbol:'SPYUSDT',live:true,step:900000,bars:[{t:now-60000,c:737}]},settings=new El();
  try{
    Date.now=()=>now;globalThis.document={createElement:()=>new El()};globalThis.localStorage={getItem:()=>null,setItem(){}};globalThis.LightweightCharts={HistogramSeries:'hist',LineSeries:'line',LineStyle:{Dashed:2}};globalThis.requestAnimationFrame=fn=>setTimeout(fn,0);
    const layer=mountMomentum({chart,context:()=>state,settings,profileStore:async(k,v)=>{if(v!==undefined)db=structuredClone(v);return structuredClone(db)}});
    layer.receive(pair,maps,d,false);
    await new Promise(r=>setTimeout(r,70));
    assert.equal(panes.length,4);assert.equal(db.length,1);assert.match(settings.afterNode.textContent,/ĐL \+/);
    assert.ok(panes[3].series[0].data.some(v=>v.value>20));
    layer.receive(pair,maps,d,true);await new Promise(r=>setTimeout(r,20));assert.match(settings.afterNode.textContent,/BẢN LƯU/);assert.equal(db.length,1);
    Date.now=()=>now+8*3600000;state.bars.push({t:now+8*3600000-60000,c:738});
    layer.receive(pair,maps,d,false);await new Promise(r=>setTimeout(r,20));
    assert.match(settings.afterNode.textContent,/THAM CHIẾU/);assert.equal(db.length,1);
    assert.equal(panes[3].series[4].data.length,1);
    assert.equal(panes[3].series[4].data[0].color,'#e7b35a');
    assert.equal(panes[3].series[0].data.at(-1).value,undefined);
    layer.receive(pair,maps,null,false);await new Promise(r=>setTimeout(r,20));
    assert.match(settings.afterNode.textContent,/THIẾU DP/);assert.equal(panes[3].series[4].data.length,0);
    const toggle=settings.querySelector().children[0].querySelector();toggle.checked=false;toggle.events.change();
    await new Promise(r=>setTimeout(r,20));assert.equal(panes.length,3);
  }finally{Date.now=realNow;for(const [k,v] of Object.entries(prior)){if(v===undefined)delete globalThis[k];else globalThis[k]=v;}}
});
