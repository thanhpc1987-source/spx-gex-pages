import {test} from 'node:test';
import assert from 'node:assert/strict';
import {drawHedge} from '../gex-hedge-pressure.mjs';

function render(mode,ref,layout={x:90,half:70,font:12,rowPixels:4,mobile:false}){
  const texts=[],strokes=[],rects=[];
  const ctx={
    save(){},restore(){},beginPath(){},clip(){},stroke(){},rect(){},moveTo(){},lineTo(){},
    fillText(text,x,y,w){texts.push({text,x,y,w,color:this.fillStyle});},
    fillRect(x,y,w,h){rects.push({x,y,w,h,color:this.fillStyle});},
    strokeRect(...args){strokes.push(args);}
  };
  const peak={strike:725,level:725,pressure:-40000,up:-30000,down:30000};
  drawHedge({context:ctx,mediaSize:{height:220},layout,data:{symbol:'SPY',mode,ref,rows:[peak],peak,max:40000,zero:false},priceToY:()=>90});
  return {texts,strokes,rects};
}
const live={live:true,stamp:'00:14 01-01',move:-.155,sourceFresh:true,updateStamp:'00:39:19 01-01'};
test('hedge header keeps source time, signed M15 delta and colored direction in four compact rows',()=>{
  const {texts,strokes,rects}=render('hedge',live);
  assert.deepEqual(texts.map(t=>t.text),['SPY · HEDGE 0DTE · LIVE','GEX 00:14 01-01 VN','Δ M15 -0.155%','← MUA','BÁN →']);
  assert.ok(texts[3].color==='#39e0ad'&&texts[4].color==='#ff7183');
  assert.equal(new Set(texts.map(t=>t.y)).size,4);
  assert.equal(rects.at(-1).h,56);
  assert.equal(strokes.length,1,'MAX sticker is retained at the strike');
});
test('reference status stays explicit and missing delta is never fabricated',()=>{
  const {texts}=render('hedge',{...live,live:false,spotEstimated:true,move:null});
  assert.match(texts[0].text,/TRỤC TC/);
  assert.equal(texts[2].text,'Δ M15 —');
});
test('sensitivity uses both shocks and color direction without importing M15 delta',()=>{
  const {texts}=render('sensitivity',live,{x:60,half:40,font:10,rowPixels:4,mobile:true});
  assert.deepEqual(texts.map(t=>t.text),['SPY · G-SENS 0DTE · MỚI','GEX 00:14 01-01 VN','↓0,1%        ↑0,1%','Xanh: MUA','Đỏ: BÁN']);
  assert.ok(texts.every(t=>t.w>0));
});
