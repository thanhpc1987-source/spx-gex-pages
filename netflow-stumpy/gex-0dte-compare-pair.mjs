import {schedulePreview} from './gex-local-schedule.mjs?v=local1';
import {fetchSelectedGex,fetchSelectedFlow} from './gex-manual-api.mjs?v=3';
export function mountGex0dteCompare(field) {
 const section=document.createElement('section');
 section.className='gex-0dte-compare';
 section.innerHTML='<h3>Phổ bên phải</h3><label>Chọn loại phổ <select class="profile-mode"><option value="gex">0DTE GEX · SPX</option><option value="flow">0DTE Δ Flow · SPX</option></select></label><label>Phạm vi <select class="profile-range"><option value="1">±1%</option><option value="2">±2%</option><option value="5" selected>±5%</option><option value="0">Toàn bộ</option></select></label><input class="profile-files" type="file" accept=".json,application/json" multiple hidden><button type="button" class="profile-refresh">Nạp thủ công hai phổ từ máy</button><button type="button" class="profile-save">Lưu phổ đang chọn</button><button type="button" class="profile-restore">Khôi phục phổ đã lưu</button><small class="profile-left-status"></small><small class="profile-status" role="status" aria-live="polite"></small><small class="profile-usage">Lượt API Tradytics · chưa xác định</small><small class="profile-schedule">Dữ liệu nhập từ máy và lưu trên trình duyệt.</small><small>SPX quy đổi xấp xỉ theo tỷ lệ 10:1 trên trục SPYUSDT.</small>';
 const style=document.createElement('style');
 style.textContent='.gex-0dte-compare{padding:10px;border:1px solid #496178;border-radius:7px;background:#101a27;margin:8px 0;white-space:normal}.gex-0dte-compare h3{font-size:14px;margin:0 0 8px}.gex-0dte-compare small{display:block;font-size:11px;line-height:1.45;color:#bac7d5;margin:6px 0}.gex-0dte-compare select,.gex-0dte-compare button{width:100%;min-height:36px;margin:4px 0}.gex-0dte-compare .profile-status{color:#ffe4a0}.gex-0dte-compare .profile-schedule{color:#9be9ff}';
 section.append(style);field.prepend(section);
 const q=s=>section.querySelector(s),mode=q('.profile-mode'),range=q('.profile-range'),status=q('.profile-status'),left=q('.profile-left-status'),cache={};
 const latestKey='netflow:local-spx-pair:latest:v1';
 try{Object.assign(cache,JSON.parse(localStorage.getItem(latestKey)||'{}'));}catch{}
 const savedKey='netflow:local-spx-pair:saved:v1';
 function normalize(s) {
  if(!s || s.symbol!=='SPX' || !Number.isFinite(s.spot) || s.spot<=0 || !Number.isFinite(Date.parse(s.snapshotAt)) || !Array.isArray(s.rows) || !s.rows.length || !s.rows.every(r=>Number.isFinite(r.strike)&&Number.isFinite(r.net))) throw Error('JSON không hợp lệ');
  if(!((s.greek==='gamma' && [0,5].includes(s.dte)) || (s.greek==='delta_flow' && s.dte===0))) throw Error('Loại phổ không hợp lệ');
  return {...s,sourceSpot:s.spot,sourceScale:10,mappedSpot:s.spot/10,target:{price:s.spot/10},rows:s.rows.map(r=>({...r,mapped:r.strike/10}))};
 }
 function stamp(s){return s?new Date(s.snapshotAt).toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh'}):'chưa có dữ liệu';}
 function publish(){
  try{localStorage.setItem(latestKey,JSON.stringify(cache));}catch{}
  left.textContent='SPX GEX 5DTE · '+stamp(cache.left);
  status.textContent=(mode.value==='gex'?'SPX GEX 0DTE':'SPX Δ Flow 0DTE')+' · '+stamp(cache[mode.value])+(cache[mode.value]?.partial?' · Dữ liệu một phần':'');
  globalThis.dispatchEvent(new CustomEvent('netflow:gex-0dte-pair',{detail:{pair:{mode:mode.value,spx5dte:cache.left,spx0dte:cache.gex,spxDeltaFlow:cache.flow},rangePct:Number(range.value)}}));
 }
 q('.profile-refresh').onclick=()=>q('.profile-files').click();
 q('.profile-files').onchange=async e=>{
  let loaded=0,failed=0;
  for(const file of e.target.files){try{const s=normalize(JSON.parse(await file.text()));cache[s.dte===5?'left':s.greek==='gamma'?'gex':'flow']=s;loaded++;}catch{failed++;}}
  publish();status.textContent+=' · Đã nạp '+loaded+' tệp, lỗi '+failed+'.';e.target.value='';
 };
 q('.profile-save').onclick=()=>{
  try{if(!cache[mode.value])throw Error();localStorage.setItem(savedKey,JSON.stringify({mode:mode.value,range:Number(range.value),left:cache.left,right:cache[mode.value]}));status.textContent='Đã lưu trên trình duyệt.';}catch{status.textContent='Chưa có phổ để lưu hoặc không lưu được.';}
 };
 q('.profile-restore').onclick=()=>{
  try{const s=JSON.parse(localStorage.getItem(savedKey)||'null');if(!s||!['gex','flow'].includes(s.mode))throw Error();
   const right=normalize(s.right),l=s.left?normalize(s.left):null;mode.value=s.mode;if([0,1,2,5].includes(s.range))range.value=String(s.range);
   if(l)cache.left=l;cache[mode.value]=right;publish();status.textContent+=' · Đã khôi phục.';
  }catch{status.textContent='Chưa có bản lưu hợp lệ.';}
 };
 mode.onchange=publish;range.onchange=publish;publish();
 const schedule=q('.profile-schedule'),usage=q('.profile-usage');
 usage.textContent='API Tradytics chỉ gọi khi bấm Gọi dữ liệu ngay.';
 let busy=false;
 async function readLocalFiles(){
  if(busy)return;
  busy=true;
  try{
   const manifest=await fetch(new URL('./data/gex-local-manifest.json',import.meta.url),{cache:'no-store'});
   if(!manifest.ok)throw Error();
   const files=(await manifest.json()).files??{};
   for(const key of ['left','gex','flow']){
    const file=files[key];
    if(typeof file!=='string'||!/^[-a-zA-Z0-9_]+\.json$/.test(file))continue;
    try{
     const response=await fetch(new URL('./data/'+file,import.meta.url),{cache:'no-store'});
     if(!response.ok)continue;
     const s=normalize(await response.json());
     if(key==='left'?(s.dte!==5||s.greek!=='gamma'):(s.dte!==0||s.greek!==(key==='gex'?'gamma':'delta_flow')))continue;
     if(!cache[key]||Date.parse(s.snapshotAt)>Date.parse(cache[key].snapshotAt))cache[key]=s;
    }catch{}
   }
   publish();
  }catch{}
  finally{busy=false;}
 }
 function tick(){
  schedule.textContent='Lịch tham khảo 09:31–12:26 ET · '+schedulePreview()+' Chỉ đọc tệp cục bộ mỗi phút.';
  if(!document.hidden)void readLocalFiles();
 }
 const refresh=document.createElement('button');
 refresh.type='button';refresh.textContent='Tải lại tệp GEX trên website';
 refresh.onclick=()=>void readLocalFiles();section.append(refresh);
 const apiPanel=document.createElement('div');
 apiPanel.innerHTML='<label>Khóa API Tradytics<input class="gex-api-key" type="password" autocomplete="off" placeholder="Chỉ dùng trong phiên này"></label><label>Phổ cần gọi<select class="gex-api-scope"><option value="5">SPX GEX 5DTE</option><option value="0">SPX GEX 0DTE</option><option value="flow">SPX Δ Flow 0DTE</option></select></label><button type="button" class="gex-api-call">Gọi GEX ngay</button><small class="gex-api-status" role="status"></small>';
 section.append(apiPanel);
 const apiKey=apiPanel.querySelector('.gex-api-key'),scope=apiPanel.querySelector('.gex-api-scope');
 const call=apiPanel.querySelector('.gex-api-call'),message=apiPanel.querySelector('.gex-api-status');
 call.onclick=async()=>{
  call.disabled=true;message.textContent='Đang lấy GEX…';
  try{
   const flow=scope.value==='flow',dte=flow?0:Number(scope.value);
   const s=normalize(flow?await fetchSelectedFlow(apiKey.value,cache.gex?.spot??cache.left?.spot):await fetchSelectedGex(apiKey.value,dte));
   if(flow){cache.flow=s;mode.value='flow';publish();message.textContent='Đã nạp SPX Δ Flow 0DTE · '+stamp(s);return;}
   cache[dte===5?'left':'gex']=s;if(dte===0){mode.value='gex';}publish();
   message.textContent='Đã nạp SPX '+dte+'DTE · '+stamp(s);
  }catch(error){message.textContent=(error?.message??'Không lấy được GEX.')+' Giữ phổ hiện có.';}
  finally{call.disabled=false;}
 };
 mode.onchange=()=>{if(mode.value==='gex')scope.value='0';publish();};
 tick();setInterval(tick,60000);
 document.addEventListener('visibilitychange',()=>{if(!document.hidden)tick();});
}
