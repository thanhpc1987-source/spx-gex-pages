// Independent cursor conversion on the SPYUSDT price pane. No ES quote feed is assumed.
const STORAGE_KEY='netflow:es-crosshair-offset:v1';
const format=new Intl.NumberFormat('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});

export function esEquivalent(spyPrice,offset=0){
  if(!Number.isFinite(spyPrice)||spyPrice<=0||!Number.isFinite(offset))return null;
  const equivalent=spyPrice*10+offset;
  return Number.isFinite(equivalent)&&equivalent>0?equivalent:null;
}

export function miniBasis(miniPrice,spyPrice){
  if(!Number.isFinite(miniPrice)||miniPrice<=0||!Number.isFinite(spyPrice)||spyPrice<=0)return null;
  const basis=miniPrice-spyPrice*10;
  return Number.isFinite(basis)?basis:null;
}
export function mountEsCrosshair({chart,price,host,symbolControl,settingsTools,getCurrentSpy=()=>null}){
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
  const setting=doc.createElement('div');setting.id='es-crosshair-setting';
  setting.style.cssText='display:inline-flex;align-items:center;gap:5px;flex-wrap:wrap;font-size:12px';
  const caption=doc.createElement('label');caption.htmlFor='es-crosshair-mini-price';caption.textContent='Giá SP500 mini hiện tại';
  setting.title='Nhập giá SP500 mini tại thời điểm hiện tại. Độ bù = giá mini nhập − SPYUSDT LIVE × 10; giữ nguyên độ bù đến lúc hiệu chỉnh lại.';
  const input=doc.createElement('input');input.id='es-crosshair-mini-price';input.type='number';input.step='0.01';input.min='0.01';
  input.placeholder='Nhập giá';input.setAttribute('aria-label','Giá SP500 mini hiện tại');
  input.style.cssText='width:98px;padding:4px 6px;background:#0e1726;border:1px solid #38546e;border-radius:4px;color:#d8e5f4;font:inherit';
  const button=doc.createElement('button');button.type='button';button.textContent='Tính';button.title='Tính lại độ bù theo giá SPYUSDT LIVE';
  const status=doc.createElement('small');status.id='es-crosshair-calibration';status.setAttribute('role','status');
  const signed=x=>(x>0?'+':'')+format.format(x);
  status.textContent='Bù '+signed(offset)+' điểm';status.style.color='#a7b5c6';
  setting.append(caption,input,button,status);settingsTools?.append(setting);
  const calibrate=()=>{
    const mini=input.value.trim()===''?NaN:Number(input.value);
    if(!Number.isFinite(mini)||mini<=0){status.textContent='Nhập giá mini hợp lệ';status.style.color='#e7b35a';return;}
    const spy=getCurrentSpy(),next=miniBasis(mini,spy);
    if(next===null){status.textContent='Chờ giá SPYUSDT LIVE';status.style.color='#e7b35a';return;}
    offset=next;status.textContent='Bù '+signed(offset)+' điểm';status.title='Mini '+format.format(mini)+' · SPY '+format.format(spy)+' · '+new Date().toLocaleString('vi-VN',{timeZone:'Asia/Ho_Chi_Minh',hourCycle:'h23'})+' VN';status.style.color='#36e3b1';
    try{globalThis.localStorage?.setItem(STORAGE_KEY,String(offset));}catch{}
    hide();
  };
  input.addEventListener('change',calibrate);input.addEventListener('keydown',event=>{if(event.key==='Enter'){event.preventDefault();calibrate();}});
  button.addEventListener('click',calibrate);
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
