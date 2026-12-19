import {priorBandAtr} from './wlr-band-shape.mjs?v=20261129-band-shape1';
export const SPY_BODY_DIVERGENCE_DEFAULTS=Object.freeze({left:3,right:2,minGap:4,maxGap:64,minPriceATR:.15,minStrength:.08});
const finite=Number.isFinite;

// Match oscillator values at PRICE pivot timestamps. No future oscillator peak
// search, no H1/NN/QQQ substitution. Only regular bullish/bearish divergences.
export function spyBodyDivergences(bars,bodyRows,{step=900000,now=Infinity,...options}={}){
  const c={...SPY_BODY_DIVERGENCE_DEFAULTS,...options};
  if(![c.left,c.right,c.minGap,c.maxGap].every(x=>Number.isInteger(x)&&x>0)||c.maxGap<c.minGap||!finite(step)||step<=0||
    !finite(c.minPriceATR)||c.minPriceATR<=0||!finite(c.minStrength)||c.minStrength<=0)throw Error('Invalid SPY body divergence parameters');
  const body=new Map(bodyRows.map(r=>[r.t,r.adjusted])),atr=priorBandAtr(bars,step),events=[],pivots=[];
  let group=[],previous=null,previousPivot={high:null,low:null};
  for(const bar of bars){
    if(bar.t+step>now)break;
    const value=body.get(bar.t),valid=[bar.t,bar.h,bar.l,bar.c,value].every(finite)&&bar.h>=bar.l;
    if(!valid||(previous!==null&&bar.t-previous!==step)){group=[];previousPivot={high:null,low:null};}
    previous=bar.t;if(!valid)continue;
    group.push({bar,strength:value,index:group.length});
    if(group.length<c.left+c.right+1)continue;
    const end=group.length-1,i=end-c.right,current=group[i],left=group.slice(i-c.left,i),right=group.slice(i+1,end+1),scale=atr.get(current.bar.t);
    if(!(scale>0))continue;
    for(const type of ['high','low']){
      const field=type==='high'?'h':'l',price=current.bar[field];
      const extreme=type==='high'?left.every(p=>price>p.bar.h)&&right.every(p=>price>=p.bar.h):left.every(p=>price<p.bar.l)&&right.every(p=>price<=p.bar.l);
      if(!extreme)continue;
      const pivot={type,t:current.bar.t,index:i,price,strength:current.strength,atr:scale,confirmedAt:bar.t+step};
      pivots.push(pivot);
      const first=previousPivot[type];previousPivot[type]=pivot;
      if(!first)continue;
      const gap=i-first.index;if(gap<c.minGap||gap>c.maxGap)continue;
      const deltaPrice=price-first.price,deltaStrength=pivot.strength-first.strength;
      const bullish=type==='low'&&deltaPrice<=-c.minPriceATR*scale&&deltaStrength>=c.minStrength;
      const bearish=type==='high'&&deltaPrice>=c.minPriceATR*scale&&deltaStrength<=-c.minStrength;
      if(bullish||bearish)events.push({id:`${type}:${first.t}:${pivot.t}`,direction:bullish?'bullish':'bearish',first,second:pivot,confirmedAt:pivot.confirmedAt,priceChangeATR:deltaPrice/scale,strengthChange:deltaStrength});
    }
  }
  return {events,pivots};
}
