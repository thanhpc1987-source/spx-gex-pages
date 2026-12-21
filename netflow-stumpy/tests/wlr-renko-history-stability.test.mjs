import test from 'node:test';
import assert from 'node:assert/strict';
import {load} from '../data.mjs';
import {weightedPriceBands} from '../engine.mjs';
import {priorBandAtr} from '../wlr-band-shape.mjs';
import {renkoHistoryStart,angleBandSegments} from '../wlr-band-angle.mjs';

const step=900000, day=86400000;
const symbols=['SPYUSDT','QQQUSDT'];

// A fixed tape that gives identical OHLC for a timestamp across differently paged requests.
function exchange(now){
  return async path=>{
    if(path.endsWith('/time'))return {serverTime:now};
    if(path.endsWith('/exchangeInfo'))return {symbols:symbols.map(symbol=>({symbol,status:'TRADING',quoteAsset:'USDT',contractType:'PERPETUAL'}))};
    const params=new URL(path,'https://fixture.test').searchParams;
    const bars=[];
    for(let t=+params.get('startTime');t<=+params.get('endTime');t+=step){
      const i=t/step, o=500+6*Math.sin(i/25)+1.3*Math.sin(i/7), c=o+Math.sin(i/3);
      bars.push([t,o,Math.max(o,c)+.6,Math.min(o,c)-.5,c,12,t+step-1,100,0,0,55]);
    }
    return bars;
  };
}

function groups(data,days,brickMode){
  const now=data.serverTime;
  const candles=data.SPYUSDT.filter(row=>row.t>=renkoHistoryStart(now,days,step));
  const bands=weightedPriceBands(candles,step), atrByTime=priorBandAtr(candles,step);
  const visibleFrom=Math.floor((now-days*day)/step)*step;
  return angleBandSegments(bands,{step,now,candles,atrByTime,stableSpy:true,brickMode,visibleFrom});
}

test('SPY M15 Renko matches on cold load, restore and history changes',async()=>{
  const now=Date.UTC(2026,11,20,10,37);
  const saved=new Map(),storage={getItem:key=>saved.get(key),setItem:(key,value)=>saved.set(key,value)};
  const read=(days,options={})=>load('15m',days,{get:exchange(now),warmupStart:renkoHistoryStart,storage:null,...options});
  const short=await read(14,{storage}), restored=await read(14,{storage}), long=await read(30);
  assert.equal(restored.restored,true);
  const switched=await read(14,{previous:long});
  assert.equal(switched.incremental,true);
  const seven=await read(7);
  for(const mode of ['auto','manual']){
    const expected=groups(long,30,mode);
    assert.ok(expected.length>20);
    assert.deepEqual(groups(short,14,mode),expected);
    assert.deepEqual(groups(switched,14,mode),expected);
    assert.deepEqual(groups(restored,14,mode),expected);
    const narrow=groups(seven,7,mode);
    const fullGroups=narrow.filter(g=>g.visibleStart===0);
    assert.ok(fullGroups.length>10);
    assert.deepEqual(fullGroups,expected.slice(-fullGroups.length));
    const next=await read(14,{get:exchange(now+step),previous:short});
    assert.equal(next.incremental,true);
    const closed=expected.slice(2,-2);
    const reloaded=groups(next,14,mode);
    const first=reloaded.findIndex(g=>g.points[0].t===closed[0].points[0].t);
    assert.deepEqual(reloaded.slice(first,first+closed.length),closed);
  }
});
