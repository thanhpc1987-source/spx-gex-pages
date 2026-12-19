const $=id=>document.getElementById(id), cache={};
const fmt=new Intl.NumberFormat('vi-VN',{notation:'compact',maximumFractionDigits:2});
function parse(s){
 s=s.data??s;
 if(s.symbol!=='SPX'||![0,5].includes(s.dte)||!Number.isFinite(Number(s.spot))||Number(s.spot)<=0||!Number.isFinite(Date.parse(s.snapshotAt??s.time))||!Array.isArray(s.rows)||!s.rows.length)throw Error('Cần symbol SPX, dte 0 hoặc 5, spot, snapshotAt và rows.');
 const flow=s.greek==='delta_flow';
 if(flow&&s.dte!==0)throw Error('Delta Flow phải là 0DTE.');
 if(!flow&&s.unit!=='usd_per_1pct_move')throw Error('GEX cần đơn vị usd_per_1pct_move.');
 const rows=s.rows.map(r=>({strike:Number(r.strike),net:Number(r.net)}));
 if(rows.some(r=>!Number.isFinite(r.strike)||r.strike<=0||!Number.isFinite(r.net)))throw Error('Strike hoặc net không hợp lệ.');
 return {key:s.dte===5?'left':flow?'flow':'gex',spot:Number(s.spot),time:s.snapshotAt??s.time,rows};
}
function plot(id,meta,data){
 const root=$(id);root.replaceChildren();
 if(!data){$(meta).textContent='Chưa có snapshot';let e=document.createElement('p');e.className='empty';e.textContent='Nạp tệp JSON để xem phổ.';root.append(e);return;}
 $(meta).textContent='Nguồn: '+new Date(data.time).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'})+' (VN) · SPX '+data.spot.toLocaleString('vi-VN');
 const range=Number($('range').value), rows=data.rows.filter(r=>!range||Math.abs(r.strike-data.spot)<=data.spot*range/100).sort((a,b)=>b.strike-a.strike);
 if(!rows.length){root.textContent='Không có strike trong phạm vi.';return;}
 const max=Math.max(1,...rows.map(r=>Math.abs(r.net)));
 for(const r of rows){const row=document.createElement('div');row.className='row';
 const strike=document.createElement('span');strike.textContent=r.strike;
 const bar=document.createElement('div');bar.className='bar';const fill=document.createElement('i');fill.className='fill '+(r.net>=0?'pos':'neg');let w=Math.abs(r.net)/max*50;fill.style.width=w+'%';fill.style.left=(r.net>=0?50:50-w)+'%';bar.append(fill);
 const val=document.createElement('span');val.className='num';val.textContent=fmt.format(r.net);row.append(strike,bar,val);root.append(row);}
}
function render(){const mode=$('mode').value;$('right-title').textContent=mode==='gex'?'SPX GEX · 0DTE':'SPX Δ Flow · 0DTE';plot('left','left-meta',cache.left);plot('right','right-meta',cache[mode]);}
$('mode').onchange=render;$('range').onchange=render;
$('files').onchange=async e=>{const notes=[];for(const file of e.target.files){try{const s=parse(JSON.parse(await file.text()));cache[s.key]=s;notes.push('Đã nạp '+file.name);}catch(err){notes.push(file.name+': '+err.message);}}$('message').textContent=notes.join(' · ');e.target.value='';render();};render();