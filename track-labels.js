// The database and existing member records use 운영 as the stable track key.
export const trackLabel=key=>key==='운영'?'운용':key;
export const trackKey=value=>value==='운용'?'운영':value;
export const trackOptions=['운영','개발'].map(key=>[key,trackLabel(key)]);

// Keep member-authored text intact except for explicit legacy level labels.
export const trackText=text=>text?.replace(/운영(?=\s*Lv\.?\s*\d)/gi,'운용');

export function searchPostTitles(query,q){
  // Only use a PostgREST disjunction for a simple track or level search.
  if(/^\[?운[영용](?:\s*Lv\.?\s*\d?)?\]?$/i.test(q)){
    const term=label=>q.replace(/운[영용]/,label);
    return query.or('title.ilike.%'+term('운영')+'%,title.ilike.%'+term('운용')+'%');
  }
  return query.ilike('title','%'+q+'%');
}
