import {WLR_BAND_MODES} from './wlr-band-shape.mjs?v=20261129-band-shape1';
const KEY='netflow:wlr-band-shape:v1';
export function mountWlrBandShape({document,storage,onChange}){
  const label=document.createElement('label'),select=document.createElement('select');
  label.className='compact-control';select.id='wlr-band-shape';select.setAttribute('aria-label','Dạng biên WLR');
  for(const [value,text] of [['original','Gốc'],['segments','Nối đoạn'],['zigzag','Zigzag']]){
    const option=document.createElement('option');option.value=value;option.textContent=text;select.append(option);
  }
  select.value='segments';
  label.title='Chỉ đổi hình hai biên WLR; đường giữa và tín hiệu giữ công thức gốc. Nối đoạn: sai lệch 0,20 ATR quá khứ, xác nhận 2 nến đóng. Zigzag: đảo nhịp trên giá trị biên, hai biên dùng chung mốc. Nét liền: đoạn đã khóa; nét đứt: đoạn tạm còn thay đổi. Không dùng điểm ngoặt trước thời điểm xác nhận.';
  label.append('Biên WLR: ',select);document.getElementById('price-bands').closest('label').after(label);
  select.onchange=()=>{
    try{storage?.setItem(KEY,JSON.stringify({mode:select.value,savedAt:Date.now()}));}
    catch{label.title+=' Không ghi được lựa chọn vào bộ nhớ trình duyệt.';}
    onChange();
  };
  return {select,restore(saved){
    try{const preference=JSON.parse(storage?.getItem(KEY)||'null');
      if(WLR_BAND_MODES.includes(preference?.mode)&&(!saved?.savedAt||preference.savedAt>=saved.savedAt))select.value=preference.mode;
    }catch{}
  }};
}
