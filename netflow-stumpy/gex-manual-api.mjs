// The key is supplied for this request only and is never saved by the page.
export async function fetchSelectedGex(apiKey,dte,fetcher=fetch){
 if(!apiKey?.trim()||![0,5].includes(dte))throw Error('Nhập khóa API và chọn kỳ hạn GEX.');
 const rows=[];let cursor=null,first=null;
 for(let page=0;page<50;page++){
  const url=new URL('https://tradytics.com/api/public/v1/options/exposure');
  for(const [k,v] of Object.entries({symbol:'SPX',greek:'gamma',by:'strike',dte,apiKey:apiKey.trim()}))
   url.searchParams.set(k,String(v));
  if(cursor)url.searchParams.set('cursor',cursor);
  let response;
  try{response=await fetcher(url.href,{cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(25000)});}
  catch{throw Error('Không kết nối được Tradytics.');}
  if(!response.ok)throw await providerError(response);
  const d=(await response.json()).data;
  if(!d||d.symbol!=='SPX'||d.greek!=='gamma'||d.unit!=='usd_per_1pct_move')
   throw Error('Nguồn trả sai loại GEX.');
  if(!first)first=d;
  if(d.time!==first.time)throw Error('Các trang dữ liệu khác thời điểm.');
  const raw=Array.isArray(d.rows)?d.rows:d.rows?.rows;
  if(!Array.isArray(raw))throw Error('Thiếu strike.');
  for(const r of raw){
   const row=Array.isArray(r)?{strike:r[0],call:r[2],put:r[3],net:r[4]}:r;
   if(!Number.isFinite(row.strike)||!Number.isFinite(row.net))throw Error('Strike không hợp lệ.');
   rows.push(row);
  }
  cursor=d.next_cursor;
  if(!cursor)break;
 }
 if(cursor||!rows.length||!Number.isFinite(first?.spot)||first.spot<=0||!Number.isFinite(Date.parse(first.time)))
  throw Error('Dữ liệu GEX chưa đầy đủ.');
 return {symbol:'SPX',greek:'gamma',dte,spot:first.spot,snapshotAt:first.time,rows,levels:first.levels,unit:first.unit};
}

export async function fetchSelectedFlow(apiKey,spot,fetcher=fetch){
 if(!apiKey?.trim()||!Number.isFinite(spot)||spot<=0)throw Error('Cần khóa API và giá SPX tham chiếu.');
 let cursor=null,latest=0;const bins=new Map(),seen=new Set();
 for(let page=0;page<50;page++){
  const url=new URL('https://tradytics.com/api/public/v1/options/flow');
  for(const [k,v] of Object.entries({symbol:'SPX',dte:0,limit:1000,apiKey:apiKey.trim()}))url.searchParams.set(k,String(v));
  if(cursor)url.searchParams.set('cursor',cursor);
  let res;try{res=await fetcher(url.href,{cache:'no-store',credentials:'omit',referrerPolicy:'no-referrer',signal:AbortSignal.timeout(25000)});}
  catch{throw Error('Không kết nối được Tradytics.');}
  if(!res.ok)throw await providerError(res);
  const body=await res.json();
  if(!Array.isArray(body.data))throw Error('Định dạng Flow không hợp lệ.');
  for(const r of body.data){
   if(seen.has(r.id))continue;seen.add(r.id);
   const t=Date.parse(r.time);
   if(r.symbol!=='SPX'||r.dte!==0||!Number.isFinite(t)||!Number.isFinite(r.strike)||
     !Number.isFinite(r.delta)||!Number.isFinite(r.size)||r.size<=0||
     !['bought','sold'].includes(r.side)||r.side_checked!==true||
     ['spread','complex'].includes(r.condition))continue;
   latest=Math.max(latest,t);
   const net=r.delta*r.size*100*(r.side==='bought'?1:-1);
   bins.set(r.strike,(bins.get(r.strike)??0)+net);
  }
  cursor=body.next_cursor;if(!cursor)break;
 }
 if(cursor)throw Error('Flow còn trang chưa tải. Hãy thử lại sau.');
 if(!bins.size||!latest)throw Error('Chưa có giao dịch SPX 0DTE đủ điều kiện.');
 return {symbol:'SPX',dte:0,greek:'delta_flow',spot,snapshotAt:new Date(latest).toISOString(),
  rows:[...bins].sort((a,b)=>a[0]-b[0]).map(([strike,net])=>({strike,net}))};
}

async function providerError(response){
 if(response.status!==429)return Error('Tradytics HTTP '+response.status);
 let code='';try{code=(await response.json())?.error?.code??'';}catch{}
 const wait=response.headers.get('Retry-After');
 const reason=code==='quota_exceeded'?'Hết hạn mức ngày':code==='rate_limited'?'Vượt giới hạn phút':'Đã chạm giới hạn API';
 return Error('Tradytics HTTP 429 · '+reason+(wait?' · thử lại sau '+wait+' giây.':'.'));
}
