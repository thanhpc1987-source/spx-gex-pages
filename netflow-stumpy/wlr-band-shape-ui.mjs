import {WLR_BAND_MODES} from './wlr-band-shape.mjs?v=20261129-band-shape1';
import {WLR_ANGLE_MODE,WLR_RENKO_DAYS,RENKO_BRICK_ATR,normalizeRenkoBrickAtr} from './wlr-band-angle.mjs?v=20270101-wlr-45-lock1';

const KEY='netflow:wlr-band-shape:v1';
const MODE_LABELS=[['original','Gốc'],['segments','Nối đoạn'],['zigzag','Zigzag'],[WLR_ANGLE_MODE,'Zigzag 3 đoạn · Renko 45°']];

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
  label.title='Chỉ đổi hình hai biên WLR. Zigzag 3 đoạn dùng Renko để lọc đường giữa WLR trong '+WLR_RENKO_DAYS+' ngày gần nhất. Mỗi cụm có tối đa ba đoạn tăng +45°, giảm −45° hoặc đi ngang 0° trên màn hình, kể cả khi zoom hoặc kéo. Biên trên là kháng cự theo đỉnh râu nến, biên dưới là hỗ trợ theo đáy râu nến của nhóm đã đóng. SPY M15 tự động dùng phân vị râu nến và nhóm tối đa 48 nến. Nét đứt có thể dịch chuyển khi nhóm đang hình thành. Nét liền khi nhóm đã chốt điểm gãy; vị trí biên theo giá có thể thay đổi theo tỷ lệ trục để giữ góc 45°. Đường giữa và tín hiệu giữ công thức gốc.';
  label.append('Biên WLR: ',select);

  const referenceLabel=document.createElement('label'),reference=document.createElement('input');
  reference.id='wlr-angle-reference';
  reference.type='checkbox';
  reference.checked=true;
  referenceLabel.title='Hiện biên WLR gốc để đối chiếu giá. Các điểm gãy Renko giữ nguyên thời gian; biên 45° được vẽ lại theo tỷ lệ màn hình khi zoom hoặc kéo.';
  referenceLabel.append(reference,'Biên gốc mờ');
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
  document.getElementById('price-bands').closest('label').after(label,referenceLabel,modeLabel,atrLabel,brickReadout);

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
    setVisible(referenceLabel,shown);
    setVisible(modeLabel,shown);
    setVisible(atrLabel,shown&&!automatic);
    setVisible(brickReadout,shown&&automatic);
    reference.disabled=brickMode.disabled=!shown;
    brickAtr.disabled=!shown||automatic;
  }
  function change(){
    const settings=brickSettings();
    brickAtr.value=settings.brickAtr.toFixed(2);
    sync();
    try{
      storage?.setItem(KEY,JSON.stringify({mode:select.value,reference:reference.checked,...settings,savedAt:Date.now()}));
    }catch{}
    onChange();
  }
  select.onchange=reference.onchange=brickMode.onchange=brickAtr.onchange=change;
  updateBrickReadout();
  sync();

  return {select,brickSettings,updateBrickReadout,restore(saved){
    try{
      const preference=JSON.parse(storage?.getItem(KEY)||'null');
      if(preference&&(!saved?.savedAt||preference.savedAt>=saved.savedAt)){
        if(WLR_BAND_MODES.includes(preference.mode)||preference.mode===WLR_ANGLE_MODE)select.value=preference.mode;
        if(typeof preference.reference==='boolean')reference.checked=preference.reference;
        if(preference.brickMode==='auto'||preference.brickMode==='manual')brickMode.value=preference.brickMode;
        if(typeof preference.brickAtr==='number')brickAtr.value=normalizeRenkoBrickAtr(preference.brickAtr).toFixed(2);
      }
    }catch{}
    brickAtr.value=brickSettings().brickAtr.toFixed(2);
    sync();
  }};
}
