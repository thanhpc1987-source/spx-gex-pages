import {WLR_BAND_MODES} from './wlr-band-shape.mjs?v=20261129-band-shape1';
import {WLR_ANGLE_MODE,WLR_RENKO_DAYS,RENKO_BRICK_ATR,normalizeRenkoBrickAtr} from './wlr-band-angle.mjs?v=20270101-wlr45-hedge-mode2';

const KEY='netflow:wlr-band-shape:v1';
const MODE_LABELS=[['original','Gốc'],['segments','Nối đoạn'],['zigzag','Zigzag'],[WLR_ANGLE_MODE,'Zigzag 3 đoạn · Renko']];

export function mountWlrBandShape({document,storage,onChange}){
  const label=document.createElement('label'),select=document.createElement('select');
  label.className='compact-control';
  select.id='wlr-band-shape';
  select.setAttribute('aria-label','Dạng biên WLR');
  for(const [value,text] of MODE_LABELS){
    const option=document.createElement('option');
    option.value=value;
    option.textContent=text;
    select.append(option);
  }
  select.value='segments';
  label.title='Renko tối đa 3 đoạn: tăng +45°, giảm −45°, ngang 0° trên màn hình. Khóa giá là chế độ riêng. Nét đứt là nhóm đang hình thành, nét liền là nhóm đã chốt.';
  label.append('Biên WLR: ',select);

  const referenceLabel=document.createElement('label'),reference=document.createElement('input');
  reference.id='wlr-angle-reference';
  reference.type='checkbox';
  reference.checked=true;
  referenceLabel.title='Biên WLR gốc nét mờ chỉ để đối chiếu giá; không bắt buộc có góc 45°.';
  referenceLabel.append(reference,'Biên gốc mờ');
  const lockLabel=document.createElement('label'),lockPrice=document.createElement('input');
  lockPrice.id='wlr-angle-lock-price-v2';lockPrice.type='checkbox';lockPrice.checked=false;
  lockLabel.title='Mặc định giữ góc ±45° theo pixel. Bật khóa giá để cố định giá biên, khi đó góc hiển thị có thể khác 45°.';
  lockLabel.append(lockPrice,'Khóa giá (không giữ 45°)');
  const modeLabel=document.createElement('label'),brickMode=document.createElement('select');
  modeLabel.className='compact-control';
  brickMode.id='wlr-renko-brick-mode';
  brickMode.setAttribute('aria-label','Chế độ kích thước viên Renko');
  for(const [value,text] of [['manual','Thủ công'],['auto','Tự động']]){
    const option=document.createElement('option');
    option.value=value;
    option.textContent=text;
    brickMode.append(option);
  }
  brickMode.value='manual';
  modeLabel.append('Viên Renko ',brickMode);
  modeLabel.title='Mục tiêu tự động là 0,35–0,85 × ATR14 theo 12 nến WLR đã đóng. SPY M15 lấy trung bình kích thước viên đang dùng và viên mục tiêu.';

  const atrLabel=document.createElement('label'),brickAtr=document.createElement('input');
  atrLabel.className='compact-control';
  brickAtr.type='number';
  brickAtr.id='wlr-renko-brick-atr';
  brickAtr.inputMode='decimal';
  brickAtr.min=String(RENKO_BRICK_ATR.min);
  brickAtr.max=String(RENKO_BRICK_ATR.max);
  brickAtr.step=String(RENKO_BRICK_ATR.step);
  brickAtr.value=RENKO_BRICK_ATR.default.toFixed(2);
  brickAtr.setAttribute('aria-label','Kích thước viên Renko theo ATR');
  if(brickAtr.style)brickAtr.style.width='4.5em';
  atrLabel.append('Kích thước ',brickAtr,' × ATR14');
  atrLabel.title='ATR chỉnh độ nhạy chia nhóm Renko. Đỉnh và đáy nến trong nhóm quyết định hai biên.';

  const brickReadout=document.createElement('output');
  brickReadout.className='compact-control';
  brickReadout.setAttribute('aria-label','Kích thước Renko tự động đang dùng');
  document.getElementById('price-bands').closest('label').after(label,referenceLabel,modeLabel,atrLabel,brickReadout,lockLabel);

  const formatAtr=new Intl.NumberFormat('vi-VN',{minimumFractionDigits:2,maximumFractionDigits:2});
  function setVisible(node,shown){
    node.hidden=!shown;
    if(node.style)node.style.display=shown?'':'none';
  }
  function brickSettings(){
    return {brickMode:brickMode.value==='auto'?'auto':'manual',brickAtr:normalizeRenkoBrickAtr(brickAtr.value)};
  }
  function updateBrickReadout(active){
    const text=Number.isFinite(active)?formatAtr.format(active)+' × ATR14':'Chờ dữ liệu WLR';
    if(brickReadout.textContent!==text)brickReadout.textContent=text;
  }
  function sync(){
    const shown=select.value===WLR_ANGLE_MODE,automatic=brickMode.value==='auto';
    setVisible(referenceLabel,shown);setVisible(lockLabel,shown);
    setVisible(modeLabel,shown);
    setVisible(atrLabel,shown&&!automatic);
    setVisible(brickReadout,shown&&automatic);
    reference.disabled=brickMode.disabled=lockPrice.disabled=!shown;
    brickAtr.disabled=!shown||automatic;
  }
  function change(){
    const settings=brickSettings();
    brickAtr.value=settings.brickAtr.toFixed(2);
    sync();
    try{
      storage?.setItem(KEY,JSON.stringify({mode:select.value,reference:reference.checked,lockPrice:lockPrice.checked,projectionVersion:2,...settings,savedAt:Date.now()}));
    }catch{}
    onChange();
  }
  select.onchange=reference.onchange=lockPrice.onchange=brickMode.onchange=brickAtr.onchange=change;
  updateBrickReadout();
  sync();

  return {select,brickSettings,updateBrickReadout,toggleProjection(){lockPrice.checked=!lockPrice.checked;change();},restore(saved){
    try{
      const preference=JSON.parse(storage?.getItem(KEY)||'null');
      if(preference&&(!saved?.savedAt||preference.savedAt>=saved.savedAt)){
        if(WLR_BAND_MODES.includes(preference.mode)||preference.mode===WLR_ANGLE_MODE)select.value=preference.mode;
        if(typeof preference.reference==='boolean')reference.checked=preference.reference;
        if(preference.projectionVersion===2&&typeof preference.lockPrice==='boolean')lockPrice.checked=preference.lockPrice;
        if(preference.brickMode==='auto'||preference.brickMode==='manual')brickMode.value=preference.brickMode;
        if(typeof preference.brickAtr==='number')brickAtr.value=normalizeRenkoBrickAtr(preference.brickAtr).toFixed(2);
      }
    }catch{}
    brickAtr.value=brickSettings().brickAtr.toFixed(2);
    sync();
  }};
}
