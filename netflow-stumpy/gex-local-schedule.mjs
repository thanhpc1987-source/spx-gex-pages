// Planned collection slots in New York time. No provider requests are made.
export const GEX_SLOTS = [
  ...Array.from({length:12},(_,i)=>571+i*5),
  ...Array.from({length:6},(_,i)=>636+i*10),
  ...Array.from({length:3},(_,i)=>706+i*20)
];
export function schedulePreview(now=Date.now()){
  const parts=Object.fromEntries(new Intl.DateTimeFormat('en-US',{
    timeZone:'America/New_York',weekday:'short',hour:'2-digit',minute:'2-digit',
    hourCycle:'h23'
  }).formatToParts(new Date(now)).map(p=>[p.type,p.value]));
  if(['Sat','Sun'].includes(parts.weekday))return 'Cuối tuần · lịch dự kiến nghỉ.';
  const minute=Number(parts.hour)*60+Number(parts.minute);
  const next=GEX_SLOTS.find(n=>n>minute);
  if(next===undefined)return 'Đã hết mốc dự kiến hôm nay.';
  const hh=String(Math.floor(next/60)).padStart(2,'0'),mm=String(next%60).padStart(2,'0');
  return 'Mốc dự kiến tiếp theo '+hh+':'+mm+' ET.';
}
