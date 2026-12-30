// Independent cursor conversion on the SPYUSDT price pane. No ES quote feed is assumed.
const STORAGE_KEY='netflow:es-crosshair-offset:v1';
const format=new Intl.NumberFormat('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});

export function esEquivalent(spyPrice,offset=0){
  if(!Number.isFinite(spyPrice)||spyPrice<=0||!Number.isFinite(offset))return null;
  const equivalent=spyPrice*10+offset;
  return Number.isFinite(equivalent)&&equivalent>0?equivalent:null;
}

export function mountEsCrosshair({chart,price,host,symbolControl,settingsTools}){
  const doc=host.ownerDocument;
  let offset=0;
  try{
    const saved=Number(globalThis.localStorage?.getItem(STORAGE_KEY)??0);
    if(Number.isFinite(saved))offset=saved;
  }catch{}
  const label=doc.createElement('div');
  label.id='es-crosshair-price';
  label.hidden=true;
  label.style.cssText='display:none;position:absolute;z-index:15;pointer-events:none;white-space:nowrap;border:1px solid #f1c66d;border-radius:4px;background:#342a16;color:#ffe4a5;padding:3px 7px;font-size:12px;font-weight:800;font-variant-numeric:tabular-nums;line-height:16px;box-shadow:0 2px 6px #0005';
  host.append(label);
  const hide=()=>{label.hidden=true;label.style.display='none';};
  const update=param=>{
    if(symbolControl.value!=='SPYUSDT'||param?.paneIndex!==0||!param.point){hide();return;}
    const {x,y}=param.point;
    const paneHeight=chart.panes()[0]?.getHeight();
    const scaleWidth=chart.priceScale('right',0)?.width?.()??64;
    const plotWidth=host.clientWidth-scaleWidth;
    if(!Number.isFinite(x)||!Number.isFinite(y)||!Number.isFinite(paneHeight)||x<0||x>plotWidth||y<0||y>=paneHeight){hide();return;}
    const spyPrice=price.coordinateToPrice(y);
    const value=esEquivalent(spyPrice,offset);
    if(value===null){hide();return;}
    label.textContent='ES ≈ '+format.format(value);
    label.title='S&P 500 E-mini quy đổi xấp xỉ từ SPYUSDT × 10 + '+format.format(offset)+' điểm. Không phải báo giá ES trực tiếp.';
    label.style.right=Math.max(0,scaleWidth+5)+'px';
    label.hidden=false;
    label.style.display='block';
    label.style.top=Math.max(0,Math.min(paneHeight-label.offsetHeight,y-label.offsetHeight/2))+'px';
  };
  const setting=doc.createElement('label');
  setting.id='es-crosshair-setting';
  setting.style.cssText='display:inline-flex;align-items:center;gap:5px;flex-wrap:wrap;font-size:12px';
  setting.textContent='Bù giá ES (điểm)';
  setting.title='Nhập giá ES thực tế trừ SPYUSDT × 10 tại cùng thời điểm. Mặc định 0. Chỉ hiệu chỉnh quy đổi, không phải báo giá trực tiếp.';
  const input=doc.createElement('input');
  input.id='es-crosshair-offset';
  input.type='number';
  input.step='0.25';
  input.value=String(offset);
  input.setAttribute('aria-label','Chênh lệch S&P 500 E-mini so với SPYUSDT nhân 10, tính bằng điểm');
  input.style.cssText='width:90px;padding:4px 6px;background:#0e1726;border:1px solid #38546e;border-radius:4px;color:#d8e5f4;font:inherit';
  setting.append(input);
  settingsTools?.append(setting);
  input.addEventListener('change',()=>{
    const next=input.value.trim()===''?0:Number(input.value);
    if(!Number.isFinite(next)){input.value=String(offset);return;}
    offset=next;input.value=String(offset);
    try{globalThis.localStorage?.setItem(STORAGE_KEY,String(offset));}catch{}
    hide();
  });
  chart.subscribeCrosshairMove(update);
  host.addEventListener('pointerleave',hide);
  symbolControl.addEventListener('change',()=>{
    hide();setting.hidden=symbolControl.value!=='SPYUSDT';
    setting.style.display=setting.hidden?'none':'inline-flex';
  });
  setting.hidden=symbolControl.value!=='SPYUSDT';
  if(setting.hidden)setting.style.display='none';
  return {label,hide};
}
