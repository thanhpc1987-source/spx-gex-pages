// Cumulative signed candle-body price movement, grouped by SPY V phase.
export function clusterCandleBody(bars,spyVByTime,step,now){
  if(!(step>0)||!Number.isFinite(now))return [];
  let total=0,phase=0,lastTime=null;
  return bars.map(bar=>{
    const point={time:bar.t/1000};
    const spyV=spyVByTime.get(bar.t)?.adjusted;
    const phaseSign=Number.isFinite(spyV)?Math.sign(spyV):0;
    const body=bar.c-bar.o;
    if(!Number.isFinite(bar.end)||bar.t>now||!Number.isFinite(bar.o)||!Number.isFinite(bar.c)||!Number.isFinite(body)||!phaseSign){
      total=0;phase=0;lastTime=null;return point;
    }
    if(phaseSign!==phase||lastTime!==bar.t-step)total=0;
    total+=body;
    phase=phaseSign;lastTime=bar.t;
    return {...point,value:total,color:total>0?'#08e8a9':total<0?'#ff4163':'#68778a'};
  });
}
