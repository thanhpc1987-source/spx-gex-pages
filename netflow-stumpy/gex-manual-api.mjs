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
  if(!response.ok)throw Error('Tradytics HTTP '+response.status);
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
