// Paint only the OHLC body on the price series' own pane and scale.
// A primitive follows chart zoom, pane resizing and price-axis dragging.
export function oiBodyWidth(spacing){
  if(!Number.isFinite(spacing)||spacing<2)return 0;
  const emphasis=Math.max(0,Math.min(1,(spacing-3)/3));
  return spacing*(.72+.18*emphasis);
}
export function oiBodyContrast(color,kind){
  if(kind==='up-oi-increase')return {body:'#1243be',border:null};
  if(kind==='down-oi-increase')return {body:'#9333ea',border:null};
  if(kind==='up-oi-decrease')return {body:'#1351ee',border:'#5eeaff'};
  if(kind==='down-oi-decrease')return {body:'#a855f7',border:'#ffb020'};
  const hex=/^#([0-9a-f]{6})$/i.exec(color??'');
  const [r,g,b]=hex?[0,2,4].map(i=>parseInt(hex[1].slice(i,i+2),16)):[0,0,0];
  // Follow the existing candle's UP/DOWN/WAIT tone, including H1/H4 colors.
  const body=g>r&&g>b?'#1351ee':r>g&&r>b?'#a855f7':'#788391';
  return {body,border:'#fff3bf'};
}
export class OiBoldCandles {
  constructor(){
    this.data=[];
    this.view={zOrder:()=> 'normal',renderer:()=>({draw:target=>this.draw(target)})};
  }
  attached({chart,series,requestUpdate}){this.chart=chart;this.series=series;this.requestUpdate=requestUpdate;}
  detached(){this.chart=null;this.series=null;this.requestUpdate=null;}
  updateAllViews(){}
  paneViews(){return [this.view];}
  setData(data){this.data=data;this.requestUpdate?.();}
  draw(target){
    if(!this.chart||!this.series||!this.data.length)return;
    const ts=this.chart.timeScale(),width=oiBodyWidth(ts.options().barSpacing);
    if(!width)return;
    target.useBitmapCoordinateSpace(({context,horizontalPixelRatio:rx,verticalPixelRatio:ry,bitmapSize})=>{
      context.save();
      for(const row of this.data){
        const x=ts.timeToCoordinate(row.time),open=this.series.priceToCoordinate(row.open),close=this.series.priceToCoordinate(row.close);
        if(x===null||open===null||close===null||x*rx<0||x*rx>bitmapSize.width)continue;
        const left=Math.round((x-width/2)*rx),right=Math.round((x+width/2)*rx),top=Math.round(Math.min(open,close)*ry),bottom=Math.round(Math.max(open,close)*ry);
        const palette=oiBodyContrast(row.color,row.oiKind),w=Math.max(1,right-left),h=Math.max(1,bottom-top);
        context.fillStyle=palette.body;context.fillRect(left,top,w,h);
        // Draw inside the body bounds to preserve the original OHLC height.
        if(palette.border&&w>=3*rx&&h>=3*ry){
          const edge=Math.max(1,Math.min(2*rx,2*ry,w/3,h/3));context.strokeStyle=palette.border;context.lineWidth=edge;
          context.strokeRect(left+edge/2,top+edge/2,w-edge,h-edge);
        }
      }
      context.restore();
    });
  }
}
