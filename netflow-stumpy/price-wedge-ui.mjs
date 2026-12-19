import {detectPriceWedges} from './price-wedge.mjs?v=20261129-wedge1';
import {CHART_SETUP_KEY,readChartSetup} from './chart-setup-state.mjs?v=20261129-pane-setup1';

export const PRICE_WEDGE_CONTROL='price-wedge-toggle';
const kindLabel=kind=>kind==='rising'?'NÊM TĂNG':kind==='falling'?'NÊM GIẢM':'NÊM HỘI TỤ';
const statusLabel=pattern=>pattern.status==='break-up'?'Phá lên':pattern.status==='break-down'?'Phá xuống':pattern.status==='inside'?'Đang nén':pattern.status==='gap'?'Ngắt dữ liệu':'Hết nêm';
export class PriceWedgePrimitive{
  constructor(){this.patterns=[];this.view={zOrder:()=> 'top',renderer:()=>({draw:target=>this.draw(target)})};}
  attached({chart,series,requestUpdate}){Object.assign(this,{chart,series,requestUpdate});}
  detached(){this.chart=null;this.series=null;this.requestUpdate=null;}
  updateAllViews(){}
  paneViews(){return [this.view];}
  setData(patterns){this.patterns=patterns;this.requestUpdate?.();}
  draw(target){
    if(!this.chart||!this.series||!this.patterns.length)return;
    target.useBitmapCoordinateSpace(({context:ctx,horizontalPixelRatio:rx,verticalPixelRatio:ry,bitmapSize})=>{
      const width=bitmapSize.width,height=bitmapSize.height,ts=this.chart.timeScale();
      const visible=this.patterns.map(pattern=>({pattern,x1:ts.timeToCoordinate(pattern.startTime/1000),x2:ts.timeToCoordinate(pattern.endTime/1000)}))
        .filter(p=>Number.isFinite(p.x1)&&Number.isFinite(p.x2)&&p.x2*rx>=0&&p.x1*rx<=width).slice(-3);
      ctx.save();ctx.beginPath();ctx.rect(0,0,width,height);ctx.clip();
      for(const {pattern:p,x1:startX,x2:endX} of visible){
        const prices=[p.upperStart,p.upperEnd,p.lowerEnd,p.lowerStart].map(value=>this.series.priceToCoordinate(value));
        if(!prices.every(Number.isFinite)||endX<=startX)continue;
        const x1=startX*rx,x2=endX*rx,[u1,u2,l2,l1]=prices.map(y=>y*ry);
        const rgb=p.status==='inside'?'251,191,36':p.status==='break-up'?'52,211,153':p.status==='break-down'?'251,113,133':'148,163,184';
        const alpha=p.status==='inside'?.95:.68;
        ctx.beginPath();ctx.moveTo(x1,u1);ctx.lineTo(x2,u2);ctx.lineTo(x2,l2);ctx.lineTo(x1,l1);ctx.closePath();
        ctx.fillStyle='rgba('+rgb+',.065)';ctx.fill();
        ctx.strokeStyle='rgba('+rgb+','+alpha+')';ctx.lineWidth=2*rx;ctx.setLineDash(p.status==='inside'?[]:[5*rx,3*rx]);
        ctx.beginPath();ctx.moveTo(x1,u1);ctx.lineTo(x2,u2);ctx.moveTo(x1,l1);ctx.lineTo(x2,l2);ctx.stroke();ctx.setLineDash([]);
        const label=kindLabel(p.kind)+' · '+p.bars+'n · co '+Math.round(p.compression*100)+'%'+(p.status==='break-up'?' · PHÁ ↑':p.status==='break-down'?' · PHÁ ↓':'');
        ctx.font=(10*ry)+'px system-ui,sans-serif';const textWidth=ctx.measureText(label).width;
        const left=Math.max(3*rx,Math.min(width-textWidth-7*rx,Math.max(x1,0)+6*rx)),top=Math.max(13*ry,Math.min(height-5*ry,u1-5*ry));
        ctx.fillStyle='rgba(10,18,30,.88)';ctx.fillRect(left-3*rx,top-11*ry,textWidth+6*rx,14*ry);
        ctx.fillStyle='rgba('+rgb+','+alpha+')';ctx.fillText(label,left,top);
        // The small ring marks when the shape first became recognizable.
        const formedX=ts.timeToCoordinate(p.formedTime/1000),formedValue=p.upper.intercept+p.upper.slope*p.formedIndex,formedY=this.series.priceToCoordinate(formedValue);
        if(Number.isFinite(formedX)&&Number.isFinite(formedY)){ctx.beginPath();ctx.arc(formedX*rx,formedY*ry,3*rx,0,Math.PI*2);ctx.stroke();}
      }
      ctx.restore();
    });
  }
}

export function mountPriceWedges({chart,price,actions,host}){
  const input=document.createElement('input');input.type='checkbox';input.id=PRICE_WEDGE_CONTROL;input.hidden=true;
  input.checked=readChartSetup()?.controls?.[PRICE_WEDGE_CONTROL]!==false;
  const button=document.createElement('button');button.type='button';button.id='price-wedge-mode';
  const text=document.createElement('span');button.append(input,text);actions.append(button);
  const layer=new PriceWedgePrimitive();price.attachPrimitive(layer);
  const help='Nêm tích lũy giá: ít nhất 16 nến đã đóng, ≥2 đỉnh và ≥2 đáy xác nhận, chạm luân phiên hai biên, co ≥20% và ≥90% giá đóng trong nêm. Hai biên được giữ cố định từ lúc nhận diện (vòng tròn nhỏ); phần bên trái là vùng tích lũy nhìn lại. Phá lên/xuống khi nến đóng vượt biên >0,25 ATR. Vàng: đang nén; xanh/đỏ: đã phá; xám: hết nêm hoặc ngắt dữ liệu. Hiện tối đa 3 nêm trong vùng đang xem. Tích lũy ở đây là giá co hẹp, không xác định gom mua hay phân phối.';
  let context=null,model={patterns:[],current:null,closedBars:0},key='',snapshot=[];
  function update(next=context){
    context=next;const enabled=input.checked;
    if(enabled&&next){
      const closed=next.bars.filter(bar=>Number.isFinite(bar.t)&&bar.t+next.step<=next.now),nextKey=[next.symbol,next.interval,next.step].join('|');
      const changed=key!==nextKey||closed.length!==snapshot.length||closed.some((b,i)=>{const old=snapshot[i];return !old||b.t!==old[0]||b.h!==old[1]||b.l!==old[2]||b.c!==old[3];});
      if(changed){model=detectPriceWedges(closed,{step:next.step,now:next.now});snapshot=closed.map(b=>[b.t,b.h,b.l,b.c]);key=nextKey;}
    }
    layer.setData(enabled&&next?model.patterns:[]);
    text.textContent='Nêm: '+(enabled?'BẬT':'TẮT');button.setAttribute('aria-pressed',String(enabled));
    const last=model.patterns.at(-1),description=enabled&&next&&last?kindLabel(last.kind)+' · '+statusLabel(last)+' · '+last.bars+' nến · co '+Math.round(last.compression*100)+'%':enabled?'Chờ vùng giá hội tụ đủ điều kiện':'Đã tắt';
    button.title=description+'. '+help;
    host.dataset.priceWedgeState=!enabled?'off':!next?'waiting':model.current?'compressing':last?.status??'waiting';
    host.dataset.priceWedgeCount=String(enabled&&next?model.patterns.length:0);
    host.dataset.priceWedgeDescription=description;
    host.dataset.priceWedgeClosedBars=String(model.closedBars);
    host.dataset.priceWedgePane='0';
  }
  button.addEventListener('click',()=>{
    input.checked=!input.checked;update();
    try{const saved=readChartSetup()??{version:1,controls:{}};localStorage.setItem(CHART_SETUP_KEY,JSON.stringify({...saved,controls:{...saved.controls,[PRICE_WEDGE_CONTROL]:input.checked}}));}
    catch{button.title+=' Không lưu được lựa chọn; hãy bấm Lưu setup để thử lại.';}
  });
  update();return {update,button,input,layer};
}
