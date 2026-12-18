import {trackOptions} from './track-labels.js';

export const dual = m => m != null && Object.hasOwn(m,'other_level');
export const limits = {'운영':3,'개발':4};

// Original track and its historical values stay in place, including in old audit snapshots.
export function progress(m){
  if(!m)return [];
  return trackOptions.map(([track,label])=>{
    const first=m.track===track;
    return {track,label,level:first?m.level:m.other_level,date:first?m.promoted_on:m.other_promoted_on,
      field:first?'level':'other_level',dateField:first?'promoted_on':'other_promoted_on'};
  }).filter(row=>row.level!=null);
}
export const summary=m=>progress(m).map(r=>r.label+' LV'+r.level).join(' · ');
export const nextSteps=m=>m?.active?progress(m).filter(r=>r.level<limits[r.track]).map(r=>
  [r.track,r.label+' · LV'+r.level+' → LV'+(r.level+1)]):[];

export function levelValues(m,data){
  const values={};
  for(const r of progress(m)){
    values[r.field]=Number(data.get(r.field));
    values[r.dateField]=data.get(r.dateField)||null;
  }
  return values;
}
