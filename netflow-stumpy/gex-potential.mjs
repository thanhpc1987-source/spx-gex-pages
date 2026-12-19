// Relative visualization, not a repriced gamma flip or a physical energy unit.
// A positive net-gamma node makes a well, a negative node makes a barrier.
// U(p) = -sum(net_i * exp(-0.5 * ((p-strike_i)/sigma)^2)).
export function gexPotentialCurve(rows,spot,{sigma=null,samples=401,rangePct=7}={}){
  if(!Array.isArray(rows)||!Number.isFinite(spot)||spot<=0)return null;
  const nodes=rows.filter(r=>Number.isFinite(r.strike)&&r.strike>0&&Number.isFinite(r.net));
  if(!nodes.length)return null;
  const near=nodes.filter(r=>Math.abs(r.strike/spot-1)<=.05).map(r=>r.strike).sort((a,b)=>a-b),gaps=[];
  for(let i=1;i<near.length;i++)if(near[i]>near[i-1])gaps.push(near[i]-near[i-1]);
  gaps.sort((a,b)=>a-b);
  const step=gaps.length?gaps[Math.floor(gaps.length/2)]:spot*.001;
  const bandwidth=sigma??Math.max(step*2,spot*.001);
  if(!Number.isFinite(bandwidth)||bandwidth<=0||!Number.isInteger(samples)||samples<3||!Number.isFinite(rangePct)||rangePct<=0||rangePct>=100)return null;
  const lo=spot*(1-rangePct/100),hi=spot*(1+rangePct/100);
  const points=Array.from({length:samples},(_,i)=>{
    const strike=lo+(hi-lo)*i/(samples-1);
    const raw=-nodes.reduce((sum,r)=>{const z=(strike-r.strike)/bandwidth;return sum+r.net*Math.exp(-.5*z*z);},0);
    return {strike,value:raw};
  });
  const peak=Math.max(0,...points.map(p=>Math.abs(p.value)));
  return {method:'gaussian-net-gex',sigma:bandwidth,rangePct,relative:true,points:points.map(p=>({strike:p.strike,value:peak?p.value/peak:0}))};
}
