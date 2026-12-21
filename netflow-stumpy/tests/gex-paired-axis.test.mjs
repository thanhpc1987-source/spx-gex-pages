import test from 'node:test';
import assert from 'node:assert/strict';
import {pairedGexMappings,pairedGexZones} from '../gex-dex-zones-pair.mjs';
import {RthGexLabels} from '../gex-rth-labels.mjs';

const snapshotAt='2026-12-18T15:00:00Z';
const spx={symbol:'SPX',sourceSpot:6200,mappedSpot:620,snapshotAt,
  rows:[{strike:6150,net:900000},{strike:6250,net:-800000}]};
const spy={symbol:'SPY',sourceSpot:600,mappedSpot:600,snapshotAt,
  rows:[{strike:595,net:40},{strike:605,net:-30}]};

function calculate(left=spx,right=spy,options={}){
  const mapping=pairedGexMappings({spx0dte:left,spy0dte:right});
  return pairedGexZones({profiles:[left,right].filter(Boolean).map(series=>({...series,mapping:mapping[series.symbol]})),
    spot:600,now:Date.parse(snapshotAt),...options});
}

test('SPX and SPY clusters share the SPY price scale and each source has equal weight',()=>{
  const mapping=pairedGexMappings({spx0dte:spx,spy0dte:spy});
  assert.equal(mapping.SPX.ratio*spx.sourceSpot,600);
  assert.equal(mapping.SPY.ratio,1);
  const zones=calculate();
  assert.equal(zones.length,2);
  assert.ok(zones.every(zone=>zone.source==='SPX+SPY'));
  assert.ok(zones.some(zone=>zone.kind==='support'&&Math.abs(zone.center-595)<.2));
  assert.ok(zones.some(zone=>zone.kind==='resistance'&&Math.abs(zone.center-605)<.2));
  const scaled={...spx,rows:spx.rows.map(row=>({...row,net:row.net*50}))};
  assert.deepEqual(calculate(scaled),zones);
});

test('a missing or older profile does not produce false confluence',()=>{
  const prior={...spx,snapshotAt:'2026-12-17T15:00:00Z'};
  const latest=calculate(prior);
  assert.equal(latest.length,2);
  assert.ok(latest.every(zone=>zone.source==='SPY'));
  assert.deepEqual(calculate(null),latest);
});

test('only a confirmed post-snapshot close can mark a broken zone',()=>{
  const step=900000, base=Date.parse(snapshotAt);
  const bar=(t,c)=>({t,c,h:c+.07,l:c-.07});
  const before=calculate(spx,spy,{step,now:base-1,bars:[bar(base-3*step,604),bar(base-2*step,606)]});
  assert.notEqual(before.find(zone=>zone.kind==='resistance').status,'broken');
  const forming=calculate(spx,spy,{step,now:base+step+1,bars:[bar(base,604),bar(base+step,607)]});
  assert.notEqual(forming.find(zone=>zone.kind==='resistance').status,'broken');
  const closed=calculate(spx,spy,{step,now:base+2*step,bars:[bar(base,604),bar(base+step,607)]});
  assert.equal(closed.find(zone=>zone.kind==='resistance').status,'broken');
});

test('zone bars and labels stay in the price-axis pane and follow the price coordinate',()=>{
  const axis=new RthGexLabels(),calls=[];
  let scale=7;
  const ctx={save(){},restore(){},beginPath(){},moveTo(){},lineTo(){},stroke(){},
    measureText:text=>({width:text.length*5}),fillText:(...args)=>calls.push(['text',...args]),
    fillRect:(...args)=>calls.push(['rect',...args])};
  axis.attached({series:{priceToCoordinate:price=>100+(600-price)*scale,options:()=>({lastValueVisible:false}),
    priceFormatter:()=>({format:value=>value.toFixed(1)})},requestUpdate(){}});
  const zones=calculate();
  axis.setZones(zones);
  assert.equal(axis.paneViews,undefined);
  assert.equal(axis.priceAxisPaneViews().length,1);
  axis.draw({context:ctx,mediaSize:{width:64,height:190}});
  const marks=calls.filter(([type,x,,w])=>type==='rect'&&x===0&&w===9);
  assert.equal(marks.length,2);
  assert.equal(calls.filter(([type,x,,w,h])=>type==='rect'&&x===5&&w===57&&h===16).length,2);
  assert.ok(calls.some(row=>row[0]==='text'&&row[1].startsWith('HT²')));
  assert.ok(calls.some(row=>row[0]==='text'&&row[1].startsWith('KC²')));
  calls.length=0;
  scale=13;
  axis.draw({context:ctx,mediaSize:{width:64,height:190}});
  assert.notDeepEqual(calls.filter(([type,x,,w])=>type==='rect'&&x===0&&w===9),marks);
});
