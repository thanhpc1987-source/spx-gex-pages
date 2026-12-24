import {ny, closeMinute} from './rth-structure.mjs';
import {isUsMarketTradingDay} from './market-calendar.mjs';

// Planned collection slots in New York time. No provider requests are made.
export const GEX_SLOTS = [
  ...Array.from({length:12},(_,i)=>571+i*5),
  ...Array.from({length:6},(_,i)=>636+i*10),
  ...Array.from({length:3},(_,i)=>706+i*20)
];
const UPDATE_GRACE_MINUTES = 2;

// Each active slot expects a new provider snapshot, not just an HTTP response.
export function gexScheduleStatus(now) {
  const {day, minute} = ny(now);
  const minuteStart = Math.floor(now / 60000) * 60000;
  const at = slot => minuteStart + (slot - minute) * 60000;
  const slots = isUsMarketTradingDay(day) ? GEX_SLOTS.filter(slot => slot < closeMinute(day)) : [];
  const expected = slots.findLast(slot => slot + UPDATE_GRACE_MINUTES <= minute);
  return {first:slots.length ? at(slots[0]) : null, last:slots.length ? at(slots.at(-1)) : null,
    expected:expected === undefined ? null : at(expected), count:slots.length};
}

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
