import {replayStopBreaks} from './sl-breaks.mjs?v=20261129-sl-break1';
self.onmessage=({data})=>{
  try{
    let lookback=256,result;
    do{result=replayStopBreaks({...data.context,lookback});if(result.events.length>=2||lookback>=data.context.price.length)break;lookback*=2;}while(true);
    self.postMessage({id:data.id,key:data.key,result});
  }
  catch(error){self.postMessage({id:data.id,key:data.key,error:error.message});}
};
